from flask import Flask, request, session, jsonify
from pymongo import MongoClient
from bson import ObjectId
from werkzeug.security import generate_password_hash, check_password_hash
from functools import wraps
import datetime
import logging
import schedule
import time
import threading
import re
import secrets

app = Flask(__name__)
app.secret_key = 'your_secret_key'
# In local development (http://localhost), Secure cookies won't be sent by the browser.
# Keep it off for dev; enable Secure when you deploy behind HTTPS.
app.config['SESSION_COOKIE_SECURE'] = False
app.config['SESSION_COOKIE_HTTPONLY'] = True  # Prevent JavaScript access
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'  # CSRF protection
app.config['PERMANENT_SESSION_LIFETIME'] = datetime.timedelta(hours=24)  # 24-hour session timeout
app.config['SESSION_REFRESH_EACH_REQUEST'] = True  # Refresh session timeout on each request

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# MongoDB setup
client = MongoClient('mongodb://localhost:27017/')
db = client['login_db']
users_collection = db['users']
products_collection = db['products']
carts_collection = db['carts']
orders_collection = db['orders']
sell_back_requests_collection = db['sell_back_requests']
sell_back_history_collection = db['sell_back_history']
scheduled_orders_collection = db['scheduled_orders']
profiles_collection = db['profiles']

# Scheduler setup
scheduler_running = False
scheduler_thread = None
scheduler_lock = threading.Lock()

# Session tracking
active_sessions = {}  # Track active sessions

def login_required(f):
    """Decorator to require login for a route."""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'username' not in session:
            return jsonify({'message': 'Please log in to access this page.'}), 401
        return f(*args, **kwargs)
    return decorated_function

def admin_required(f):
    """Decorator to require admin login for a route."""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'admin' not in session:
            return jsonify({'message': 'Admin login required.'}), 403
        return f(*args, **kwargs)
    return decorated_function

@app.before_request
def session_management():
    """Manage session timeout and validation."""
    session.permanent = True
    app.permanent_session_lifetime = datetime.timedelta(hours=24)
    
    # Check if user has an active session
    if 'username' in session:
        if 'session_id' not in session:
            session['session_id'] = secrets.token_hex(16)
        
        if 'login_time' not in session:
            session['login_time'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
        
        # Check session timeout (24 hours)
        try:
            login_time_str = session.get('login_time')
            if login_time_str:
                login_time = datetime.datetime.fromisoformat(login_time_str)
                if datetime.datetime.now(datetime.timezone.utc) - login_time > datetime.timedelta(hours=24):
                    session.clear()
                    return jsonify({'message': 'Your session has expired. Please log in again.'}), 401
        except (ValueError, TypeError):
            # Invalid datetime format, reset login time
            session['login_time'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
    
    # Check if admin has an active session
    if 'admin' in session:
        if 'admin_session_id' not in session:
            session['admin_session_id'] = secrets.token_hex(16)
        
        if 'admin_login_time' not in session:
            session['admin_login_time'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
        
        # Check admin session timeout (24 hours)
        try:
            admin_login_time_str = session.get('admin_login_time')
            if admin_login_time_str:
                admin_login_time = datetime.datetime.fromisoformat(admin_login_time_str)
                if datetime.datetime.now(datetime.timezone.utc) - admin_login_time > datetime.timedelta(hours=24):
                    session.clear()
                    return jsonify({'message': 'Your admin session has expired. Please log in again.'}), 401
        except (ValueError, TypeError):
            # Invalid datetime format, reset login time
            session['admin_login_time'] = datetime.datetime.now(datetime.timezone.utc).isoformat()

def run_scheduler():
    """Run the schedule loop in a separate thread."""
    global scheduler_running
    logger.debug("run_scheduler: Starting scheduler loop")
    while scheduler_running:
        schedule.run_pending()
        time.sleep(1)  # Sleep to avoid high CPU usage
    logger.debug("run_scheduler: Exiting scheduler loop")

def get_user_purchased_items(username):
    """Get all products purchased by a user with quantities and available sell back qty."""
    try:
        # Get all orders for this user
        user_orders = list(orders_collection.find({'username': username}))
        
        # Calculate total quantity purchased per product
        purchased_items = {}
        for order in user_orders:
            for item in order.get('items', []):
                product_id = item.get('product_id')
                quantity = item.get('quantity', 0)
                if product_id in purchased_items:
                    purchased_items[product_id]['total_purchased'] += quantity
                else:
                    purchased_items[product_id] = {'total_purchased': quantity}
        
        # Get already sold back quantity per product
        sell_back_history = list(sell_back_history_collection.find({'user_id': username}))
        for history_item in sell_back_history:
            product_id = history_item.get('product_id', history_item.get('product_name'))
            quantity = history_item.get('quantity', 0)
            if product_id in purchased_items:
                purchased_items[product_id]['total_sold_back'] = purchased_items[product_id].get('total_sold_back', 0) + quantity
        
        # Calculate available quantity for sell back
        for product_id in purchased_items:
            total_purchased = purchased_items[product_id]['total_purchased']
            total_sold_back = purchased_items[product_id].get('total_sold_back', 0)
            purchased_items[product_id]['available_for_sellback'] = max(0, total_purchased - total_sold_back)
        
        return purchased_items
    except Exception as e:
        logger.error(f"Error getting purchased items for {username}: {e}")
        return {}

def process_scheduled_orders():
    """Process all scheduled orders that need to run"""
    try:
        now = datetime.datetime.now()
        logger.info(f"Checking scheduled orders at {now}")
        scheduled_orders = list(scheduled_orders_collection.find({
            'schedule_interval': {'$gt': 0},
            'next_run': {'$lte': now}
        }))
        
        if scheduled_orders:
            logger.info(f"Processing {len(scheduled_orders)} orders: {[str(order['_id']) for order in scheduled_orders]}")
        else:
            logger.info("No scheduled orders to process")
            
        for scheduled_order in scheduled_orders:
            logger.info(f"Processing order {scheduled_order['_id']} with interval {scheduled_order['schedule_interval']} minutes")
            orders_collection.insert_one({
                'username': scheduled_order['username'],
                'items': list(scheduled_order['items']),
                'total': scheduled_order['total'],
                'status': 'Scheduled',
                'scheduled_from': scheduled_order['_id'],
                'created_at': now
            })
            
            scheduled_orders_collection.update_one(
                {'_id': scheduled_order['_id']},
                {'$set': {
                    'last_run': now,
                    'next_run': now + datetime.timedelta(minutes=scheduled_order['schedule_interval'])
                }}
            )
            logger.info(f"Updated last_run and next_run for order {scheduled_order['_id']}")
    except Exception as e:
        logger.error(f"Error in scheduler job: {e}")

@app.route('/api/scheduler/status')
def api_scheduler_status():
    global scheduler_running
    with scheduler_lock:
        pending_jobs = schedule.get_jobs()
        status = {
            'running': scheduler_running,
            'jobs': [
                {
                    'id': 'process_scheduled_orders',
                    'next_run_time': str(job.next_run) if job else 'Pending'
                }
                for job in pending_jobs
            ]
        }
    logger.debug(f"Scheduler status: {status}")
    return jsonify(status)

@app.teardown_appcontext
def shutdown_scheduler(exception=None):
    global scheduler_running, scheduler_thread
    logger.debug("teardown_appcontext called")




@app.route('/api/auth/login', methods=['POST'])
def api_login():
    payload = request.get_json(silent=True) or {}
    username = (payload.get('username') or '').strip()
    password = payload.get('password') or ''

    if not username or not password:
        return jsonify({'message': 'Username and password are required'}), 400

    # Admin login (matches existing HTML form behavior)
    if username == 'admin' and password == 'admin123':
        session.clear()
        session['admin'] = username
        session['admin_login_time'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
        session['admin_session_id'] = secrets.token_hex(16)
        session['admin_ip'] = request.remote_addr
        logger.info(f"Admin API login successful from IP: {request.remote_addr}")
        return jsonify({'message': 'Admin login successful', 'role': 'admin'}), 200

    user = users_collection.find_one({'username': username})
    if user and check_password_hash(user.get('password', ''), password):
        session.clear()
        session['username'] = username
        session['login_time'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
        session['session_id'] = secrets.token_hex(16)
        session['user_ip'] = request.remote_addr
        logger.info(f"User API login successful for '{username}' from IP: {request.remote_addr}")
        return jsonify({'message': 'Login successful', 'role': 'user'}), 200

    logger.warning(f"Failed API login attempt for username: {username} from IP: {request.remote_addr}")
    return jsonify({'message': 'Invalid credentials'}), 401


@app.route('/api/auth/register', methods=['POST'])
def api_register():
    payload = request.get_json(silent=True) or {}
    username = (payload.get('username') or '').strip()
    password = payload.get('password') or ''

    if not username:
        return jsonify({'message': 'Username is required'}), 400
    if len(password) < 6:
        return jsonify({'message': 'Password must be at least 6 characters long'}), 400

    if users_collection.find_one({'username': username}):
        return jsonify({'message': 'Username already exists'}), 409

    hashed_password = generate_password_hash(password)
    users_collection.insert_one({'username': username, 'password': hashed_password})
    return jsonify({'message': 'Registered successfully'}), 201


def api_login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if 'username' not in session:
            return jsonify({'message': 'Authentication required'}), 401
        return f(*args, **kwargs)
    return decorated


def api_admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if 'admin' not in session:
            return jsonify({'message': 'Admin authentication required'}), 403
        return f(*args, **kwargs)
    return decorated


def _oid(value):
    try:
        return str(value)
    except Exception:
        return value


def _dt(value):
    if value is None:
        return None
    if isinstance(value, str):
        return value
    if isinstance(value, datetime.datetime):
        try:
            # ensure JSON-safe & consistent
            if value.tzinfo is None:
                return value.replace(tzinfo=datetime.timezone.utc).isoformat()
            return value.isoformat()
        except Exception:
            return str(value)
    return str(value)


@app.route('/api/products', methods=['GET'])
@api_login_required
def api_products():
    products = []
    for p in products_collection.find():
        products.append({
            '_id': _oid(p.get('_id')),
            'name': p.get('name'),
            'description': p.get('description'),
            'price': p.get('price', 0),
            'image': p.get('image'),
            'category': p.get('category'),
            'has_sell_back': bool(p.get('has_sell_back', False)),
        })
    return jsonify(products), 200


@app.route('/api/cart', methods=['GET'])
@api_login_required
def api_get_cart():
    username = session['username']
    cart = carts_collection.find_one({'username': username}) or {'items': []}
    items_out = []
    for item in cart.get('items', []):
        product_id = item.get('product_id')
        if not product_id:
            continue
        product = products_collection.find_one({'_id': ObjectId(product_id)})
        if not product:
            continue
        qty = int(item.get('quantity', 1) or 1)
        price = float(product.get('price', 0) or 0)
        items_out.append({
            'product_id': str(product.get('_id')),
            'name': product.get('name'),
            'price': price,
            'image': product.get('image'),
            'quantity': qty,
            'total': price * qty,
        })
    return jsonify({'items': items_out}), 200


@app.route('/api/cart/add', methods=['POST'])
@api_login_required
def api_cart_add():
    username = session['username']
    payload = request.get_json(silent=True) or {}
    product_id = payload.get('product_id')
    quantity = int(payload.get('quantity', 1) or 1)

    if not product_id:
        return jsonify({'message': 'product_id is required'}), 400
    if quantity < 1:
        return jsonify({'message': 'quantity must be at least 1'}), 400

    try:
        product = products_collection.find_one({'_id': ObjectId(product_id)})
    except Exception:
        product = None
    if not product:
        return jsonify({'message': 'Product not found'}), 404

    cart = carts_collection.find_one({'username': username})
    if not cart:
        carts_collection.insert_one({'username': username, 'items': [{'product_id': product_id, 'quantity': quantity}]})
        return jsonify({'message': 'Added to cart'}), 200

    items = cart.get('items', [])
    for it in items:
        if it.get('product_id') == product_id:
            it['quantity'] = int(it.get('quantity', 0) or 0) + quantity
            break
    else:
        items.append({'product_id': product_id, 'quantity': quantity})

    carts_collection.update_one({'_id': cart['_id']}, {'$set': {'items': items}})
    return jsonify({'message': 'Added to cart'}), 200


@app.route('/api/cart/remove/<product_id>', methods=['DELETE'])
@api_login_required
def api_cart_remove(product_id):
    username = session['username']
    cart = carts_collection.find_one({'username': username})
    if not cart:
        return jsonify({'message': 'Cart is empty'}), 404

    items = [it for it in cart.get('items', []) if it.get('product_id') != product_id]
    if items:
        carts_collection.update_one({'_id': cart['_id']}, {'$set': {'items': items}})
    else:
        carts_collection.delete_one({'_id': cart['_id']})
    return jsonify({'message': 'Removed'}), 200


@app.route('/api/orders/place', methods=['POST'])
@api_login_required
def api_place_order():
    username = session['username']
    cart = carts_collection.find_one({'username': username})
    if not cart or not cart.get('items'):
        return jsonify({'message': 'Your cart is empty'}), 400

    order_items = []
    order_total = 0.0
    for item_data in cart.get('items', []):
        product = products_collection.find_one({'_id': ObjectId(item_data['product_id'])})
        if not product:
            continue
        quantity = int(item_data.get('quantity', 1) or 1)
        price = float(product.get('price', 0) or 0)
        item_total = price * quantity
        order_total += item_total
        order_items.append({
            'product_id': str(product.get('_id')),
            'name': product.get('name'),
            'price': price,
            'quantity': quantity,
            'total': item_total
        })

    if not order_items:
        return jsonify({'message': 'No valid items found in cart'}), 400

    now = datetime.datetime.now(datetime.timezone.utc)
    result = orders_collection.insert_one({
        'username': username,
        'items': order_items,
        'total': order_total,
        'status': 'Placed',
        'created_at': now
    })
    carts_collection.delete_one({'username': username})

    return jsonify({
        'orderId': str(result.inserted_id),
        'items': order_items,
        'total': order_total,
        'status': 'Placed',
        'createdAt': _dt(now),
    }), 200


@app.route('/api/orders/history', methods=['GET'])
@api_login_required
def api_orders_history():
    username = session['username']
    orders = []
    for o in orders_collection.find({'username': username}).sort('created_at', -1):
        orders.append({
            '_id': _oid(o.get('_id')),
            'items': o.get('items', []),
            'total': o.get('total', 0),
            'status': o.get('status', 'Placed'),
            'created_at': _dt(o.get('created_at')),
        })
    return jsonify(orders), 200


@app.route('/api/orders/<order_id>', methods=['GET'])
@api_login_required
def api_order_by_id(order_id):
    username = session['username']
    try:
        doc = orders_collection.find_one({'_id': ObjectId(order_id), 'username': username})
    except Exception:
        doc = None
    if not doc:
        return jsonify({'message': 'Order not found'}), 404
    return jsonify({
        'orderId': _oid(doc.get('_id')),
        'items': doc.get('items', []),
        'total': doc.get('total', 0),
        'status': doc.get('status'),
        'createdAt': _dt(doc.get('created_at')),
    }), 200


@app.route('/api/orders/schedule', methods=['POST'])
@api_login_required
def api_schedule_order():
    username = session['username']
    payload = request.get_json(silent=True) or {}
    interval = int(payload.get('schedule_interval', 0) or 0)
    if interval <= 0:
        return jsonify({'message': 'Please select a valid schedule interval'}), 400

    cart = carts_collection.find_one({'username': username})
    if not cart or not cart.get('items'):
        return jsonify({'message': 'Your cart is empty'}), 400

    order_items = []
    order_total = 0.0
    for item_data in cart.get('items', []):
        product = products_collection.find_one({'_id': ObjectId(item_data['product_id'])})
        if not product:
            continue
        quantity = int(item_data.get('quantity', 1) or 1)
        price = float(product.get('price', 0) or 0)
        item_total = price * quantity
        order_total += item_total
        order_items.append({
            'product_id': str(product.get('_id')),
            'name': product.get('name'),
            'price': price,
            'quantity': quantity,
            'total': item_total
        })

    now = datetime.datetime.now(datetime.timezone.utc)
    result = scheduled_orders_collection.insert_one({
        'username': username,
        'items': order_items,
        'total': order_total,
        'schedule_interval': interval,
        'scheduled_at': now,
        'last_run': None,
        'next_run': now + datetime.timedelta(minutes=interval)
    })
    carts_collection.delete_one({'username': username})

    return jsonify({
        '_id': str(result.inserted_id),
        'items': order_items,
        'total': order_total,
        'schedule_interval': interval,
        'scheduled_at': _dt(now),
        'last_run': None,
        'next_run': _dt(now + datetime.timedelta(minutes=interval)),
    }), 201


@app.route('/api/scheduler/start', methods=['POST'])
@api_login_required
def api_start_scheduler():
    global scheduler_running, scheduler_thread
    with scheduler_lock:
        if not scheduler_running:
            schedule.clear()
            schedule.every(5).seconds.do(process_scheduled_orders)
            scheduler_running = True
            scheduler_thread = threading.Thread(target=run_scheduler, daemon=True)
            scheduler_thread.start()
            logger.info("Scheduler started via API")
            return jsonify({'message': 'Auto-order scheduler has been started', 'running': True}), 200
        else:
            return jsonify({'message': 'Scheduler is already running', 'running': True}), 200

@app.route('/api/scheduler/stop', methods=['POST'])
@api_login_required
def api_stop_scheduler():
    global scheduler_running, scheduler_thread
    with scheduler_lock:
        if scheduler_running:
            scheduler_running = False
            schedule.clear()
            if scheduler_thread:
                scheduler_thread = None
            logger.info("Scheduler stopped via API")
            return jsonify({'message': 'Scheduler successfully stopped', 'running': False}), 200
        else:
            return jsonify({'message': 'Scheduler is not running', 'running': False}), 200

@app.route('/api/scheduled-orders', methods=['GET'])
@api_login_required
def api_scheduled_orders():
    username = session['username']
    out = []
    for so in scheduled_orders_collection.find({'username': username}).sort('scheduled_at', -1):
        out.append({
            '_id': _oid(so.get('_id')),
            'items': so.get('items', []),
            'total': so.get('total', 0),
            'schedule_interval': so.get('schedule_interval', 0),
            'scheduled_at': _dt(so.get('scheduled_at')),
            'last_run': _dt(so.get('last_run')),
            'next_run': _dt(so.get('next_run')),
        })
    return jsonify(out), 200


@app.route('/api/scheduled-orders/<schedule_id>/cancel', methods=['DELETE'])
@api_login_required
def api_cancel_scheduled(schedule_id):
    username = session['username']
    try:
        res = scheduled_orders_collection.delete_one({'_id': ObjectId(schedule_id), 'username': username})
    except Exception:
        res = None
    if not res or res.deleted_count == 0:
        return jsonify({'message': 'Scheduled order not found'}), 404
    return jsonify({'message': 'Scheduled order cancelled'}), 200


@app.route('/api/user/profile', methods=['GET'])
@api_login_required
def api_get_profile():
    username = session['username']
    profile = profiles_collection.find_one({'username': username}) or {}
    return jsonify({
        'username': username,
        'address': profile.get('address', ''),
        'phone_no': profile.get('phone_no', ''),
    }), 200


@app.route('/api/user/profile', methods=['PUT'])
@api_login_required
def api_update_profile():
    username = session['username']
    payload = request.get_json(silent=True) or {}
    address = (payload.get('address') or '').strip()
    phone_no = (payload.get('phone_no') or '').strip()

    if phone_no and not re.match(r'^\d{10}$', phone_no):
        return jsonify({'message': 'Phone number must be exactly 10 digits'}), 400

    profiles_collection.update_one(
        {'username': username},
        {'$set': {
            'address': address,
            'phone_no': phone_no,
            'updated_at': datetime.datetime.now(datetime.timezone.utc)
        }},
        upsert=True
    )
    return jsonify({'message': 'Profile updated successfully'}), 200


@app.route('/api/sell-back/my-history', methods=['GET'])
@api_login_required
def api_sell_back_history():
    username = session['username']
    out = []
    for h in sell_back_history_collection.find({'user_id': username}).sort('sell_back_date', -1):
        out.append({
            'id': _oid(h.get('_id')),
            'user_id': h.get('user_id'),
            'product_id': h.get('product_id'),
            'product_name': h.get('product_name'),
            'quantity': h.get('quantity', 0),
            'sell_back_price': h.get('sell_back_price', 0),
            'sell_back_date': _dt(h.get('sell_back_date')),
        })
    return jsonify(out), 200


@app.route('/api/sell-back/eligible-products', methods=['GET'])
@api_login_required
def api_sell_back_eligible():
    username = session['username']
    purchased = get_user_purchased_items(username)
    sellable_products = []

    for product_id, stats in purchased.items():
        available = int(stats.get('available_for_sellback', 0) or 0)
        if available <= 0:
            continue
        try:
            product = products_collection.find_one({'_id': ObjectId(product_id)})
        except Exception:
            product = None
        if not product:
            continue
        sellable_products.append({
            'product_id': str(product.get('_id')),
            'name': product.get('name'),
            'available_quantity': available,
        })

    return jsonify(sellable_products), 200


@app.route('/api/sell-back/request', methods=['POST'])
@api_login_required
def api_sell_back_request():
    username = session['username']
    payload = request.get_json(silent=True) or {}
    product_id = payload.get('product_id')
    quantity = int(payload.get('quantity', 0) or 0)

    if not product_id or quantity <= 0:
        return jsonify({'message': 'product_id and quantity are required'}), 400

    # Validate available quantity
    purchased = get_user_purchased_items(username)
    stats = purchased.get(product_id)
    available = int((stats or {}).get('available_for_sellback', 0) or 0)
    if available <= 0:
        return jsonify({'message': 'This product is not eligible for sell back'}), 400
    if quantity > available:
        return jsonify({'message': f'You can sell back up to {available} units of this product'}), 400

    try:
        product = products_collection.find_one({'_id': ObjectId(product_id)})
    except Exception:
        product = None
    if not product:
        return jsonify({'message': 'Product not found'}), 404

    pending_request = sell_back_requests_collection.find_one({
        'username': username,
        'product_id': product_id,
        'status': 'Pending'
    })
    if pending_request:
        return jsonify({'message': 'You already have a pending sell-back request for this product'}), 409

    sell_back_requests_collection.insert_one({
        'username': username,
        'product_id': product_id,
        'product_name': product.get('name'),
        'quantity': quantity,
        'status': 'Pending',
        'request_date': datetime.datetime.now(datetime.timezone.utc)
    })

    return jsonify({'message': 'Sell-back request submitted'}), 201


@app.route('/api/admin/orders', methods=['GET'])
@api_admin_required
def api_admin_orders():
    out = []
    for o in orders_collection.find().sort('created_at', -1):
        out.append({
            '_id': _oid(o.get('_id')),
            'username': o.get('username'),
            'items': o.get('items', []),
            'total': o.get('total', 0),
            'status': o.get('status', ''),
            'created_at': _dt(o.get('created_at')),
        })
    return jsonify(out), 200


@app.route('/api/admin/products', methods=['POST'])
@api_admin_required
def api_admin_add_product():
    if request.content_type and request.content_type.startswith('multipart/form-data'):
        name = (request.form.get('name') or '').strip()
        category = (request.form.get('category') or '').strip()
        description = (request.form.get('description') or '').strip()
        has_sell_back = request.form.get('has_sell_back', 'false').lower() == 'true'

        try:
            price = float(request.form.get('price', 0) or 0)
        except Exception:
            price = None

        image_file = request.files.get('image')
        image = None

        if image_file and image_file.filename:
            import os
            from werkzeug.utils import secure_filename

            filename = secrets.token_hex(8) + "_" + secure_filename(image_file.filename)
            upload_dir = os.path.join(app.root_path, 'static', 'uploads')
            os.makedirs(upload_dir, exist_ok=True)

            filepath = os.path.join(upload_dir, filename)
            image_file.save(filepath)

            image = f'http://localhost:5000/static/uploads/{filename}'

    else:
        payload = request.get_json(silent=True) or {}

        name = (payload.get('name') or '').strip()
        category = (payload.get('category') or '').strip()
        description = (payload.get('description') or '').strip()
        image = (payload.get('image') or '').strip() or None
        has_sell_back = bool(payload.get('has_sell_back', False))

        try:
            price = float(payload.get('price', 0) or 0)
        except Exception:
            price = None

    if not name or not category or not description:
        return jsonify({'message': 'name, category, and description are required'}), 400
    if price is None or price < 0:
        return jsonify({'message': 'Invalid price'}), 400

    result = products_collection.insert_one({
        'name': name,
        'category': category,
        'description': description,
        'price': price,
        'image': image,
        'has_sell_back': has_sell_back,
        'created_at': datetime.datetime.now(datetime.timezone.utc),
    })

    return jsonify({'message': 'Product added', '_id': str(result.inserted_id)}), 201


@app.route('/api/admin/sell-back/requests', methods=['GET'])
@api_admin_required
def api_admin_sell_back_requests():
    out = []
    for r in sell_back_requests_collection.find({'status': 'Pending'}).sort('request_date', -1):
        out.append({
            '_id': _oid(r.get('_id')),
            'user_id': r.get('username'),
            'product_id': r.get('product_id'),
            'product_name': r.get('product_name'),
            'quantity': r.get('quantity', 0),
            'status': r.get('status', 'Pending'),
            'request_date': _dt(r.get('request_date')),
        })
    return jsonify(out), 200


@app.route('/api/admin/sell-back/process', methods=['POST'])
@api_admin_required
def api_admin_process_sell_back():
    payload = request.get_json(silent=True) or {}
    request_id = payload.get('request_id')
    sell_back_price = payload.get('sell_back_price')

    if not request_id or sell_back_price is None:
        return jsonify({'message': 'request_id and sell_back_price are required'}), 400

    try:
        sell_back_price = float(sell_back_price)
    except Exception:
        return jsonify({'message': 'sell_back_price must be a number'}), 400

    try:
        request_doc = sell_back_requests_collection.find_one({'_id': ObjectId(request_id)})
    except Exception:
        request_doc = None
    if not request_doc:
        return jsonify({'message': 'Sell-back request not found'}), 404

    username = request_doc.get('username')
    product_name = request_doc.get('product_name')
    product_id = request_doc.get('product_id')
    quantity = int(request_doc.get('quantity', 0) or 0)
    if quantity <= 0:
        return jsonify({'message': 'Invalid request quantity'}), 400

    sell_back_history_collection.insert_one({
        'user_id': username,
        'product_id': product_id,
        'product_name': product_name,
        'quantity': quantity,
        'sell_back_price': sell_back_price,
        'sell_back_date': datetime.datetime.now(datetime.timezone.utc),
        'processed_by': session.get('admin'),
    })

    sell_back_requests_collection.delete_one({'_id': ObjectId(request_id)})
    return jsonify({'message': 'Sell-back processed'}), 200


@app.route('/api/admin/sell-back/history', methods=['GET'])
@api_admin_required
def api_admin_sell_back_history():
    out = []
    for h in sell_back_history_collection.find().sort('sell_back_date', -1):
        out.append({
            '_id': _oid(h.get('_id')),
            'user_id': h.get('user_id'),
            'product_id': h.get('product_id'),
            'product_name': h.get('product_name'),
            'quantity': h.get('quantity', 0),
            'sell_back_price': h.get('sell_back_price', 0),
            'sell_back_date': _dt(h.get('sell_back_date')),
        })
    return jsonify(out), 200


@app.route('/api/admin/analytics', methods=['GET'])
@api_admin_required
def api_admin_analytics():
    thirty_days_ago = datetime.datetime.now() - datetime.timedelta(days=30)
    
    # 1. Sales Trends & Popular Products
    sales_trends_dict = {}
    popular_products_dict = {}
    
    for order in orders_collection.find({'created_at': {'$gte': thirty_days_ago}}):
        if isinstance(order.get('created_at'), datetime.datetime):
            date_str = order['created_at'].strftime('%Y-%m-%d')
            sales_trends_dict[date_str] = sales_trends_dict.get(date_str, 0) + order.get('total', 0)
            
            for item in order.get('items', []):
                name = item.get('name', 'Unknown')
                try:
                    qty = int(item.get('quantity', 1))
                except (ValueError, TypeError):
                    qty = 1
                popular_products_dict[name] = popular_products_dict.get(name, 0) + qty

    sales_trends = [{'date': k, 'revenue': v} for k, v in sorted(sales_trends_dict.items())]
    popular_products = [{'name': k, 'quantity': v} for k, v in sorted(popular_products_dict.items(), key=lambda x: x[1], reverse=True)[:5]]

    # 3. Sell-back Trends
    sellback_trends_dict = {}
    for sb in sell_back_history_collection.find({'sell_back_date': {'$gte': thirty_days_ago}}):
        if isinstance(sb.get('sell_back_date'), datetime.datetime):
            date_str = sb['sell_back_date'].strftime('%Y-%m-%d')
            try:
                qty = int(sb.get('quantity', 0))
            except (ValueError, TypeError):
                qty = 0
            sellback_trends_dict[date_str] = sellback_trends_dict.get(date_str, 0) + qty
            
    sell_back_trends = [{'date': k, 'quantity': v} for k, v in sorted(sellback_trends_dict.items())]

    return jsonify({
        'sales_trends': sales_trends,
        'popular_products': popular_products,
        'sell_back_trends': sell_back_trends
    }), 200

@app.route('/api/admin/user/profile', methods=['POST'])
@api_admin_required
def api_admin_user_profile():
    payload = request.get_json(silent=True) or {}
    username = (payload.get('username') or '').strip()
    if not username:
        return jsonify({'message': 'username is required'}), 400

    user = users_collection.find_one({'username': username})
    if not user:
        return jsonify({'message': 'User not found'}), 404

    profile = profiles_collection.find_one({'username': username}) or {}
    return jsonify({
        'username': username,
        'address': profile.get('address', ''),
        'phone_no': profile.get('phone_no', ''),
    }), 200

@app.route('/api/auth/logout', methods=['POST'])
def api_logout():
    username = session.get('username', 'Unknown')
    admin = session.get('admin', None)
    session.clear()
    if admin:
        logger.info(f"Admin '{admin}' logged out via API")
    else:
        logger.info(f"User '{username}' logged out via API")
    return jsonify({'message': 'Logged out successfully'}), 200

if __name__ == '__main__':
    try:
        # Run as a single stable dev process (no reloader)
        app.run(debug=False, use_reloader=False)
    finally:
        with scheduler_lock:
            if scheduler_running:
                scheduler_running = False
                schedule.clear()
                scheduler_thread = None
                logger.info("Scheduler shut down")
        client.close()