import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function AddNewProduct() {
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    description: '',
    price: '',
    imageFile: null,
  });

  const [imagePreview, setImagePreview] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData((prev) => ({ ...prev, imageFile: file }));
      setImagePreview(URL.createObjectURL(file));
    } else {
      setFormData((prev) => ({ ...prev, imageFile: null }));
      setImagePreview(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    if (!formData.name || !formData.category || !formData.description) {
      setError('Please fill all fields');
      setLoading(false);
      return;
    }

    try {
      const submitData = new FormData();
      submitData.append('name', formData.name);
      submitData.append('category', formData.category);
      submitData.append('description', formData.description);
      submitData.append('price', formData.price);

      if (formData.imageFile) {
        submitData.append('image', formData.imageFile);
      }

      const res = await fetch('/api/admin/products', {
        method: 'POST',
        body: submitData,
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      setSuccess('Product added successfully!');
      setFormData({
        name: '',
        category: '',
        description: '',
        price: '',
        imageFile: null,
      });
      setImagePreview(null);

      setTimeout(() => navigate('/admin/dashboard'), 1500);

    } catch (err) {
      setError(err.message || 'Error adding product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <h2>Add Product</h2>

      {error && <p style={{color:'red'}}>{error}</p>}
      {success && <p style={{color:'green'}}>{success}</p>}

      <form onSubmit={handleSubmit}>
        <input name="name" value={formData.name} onChange={handleChange} placeholder="Name" />
        <input name="category" value={formData.category} onChange={handleChange} placeholder="Category" />
        <input name="description" value={formData.description} onChange={handleChange} placeholder="Description" />
        <input name="price" value={formData.price} onChange={handleChange} placeholder="Price" />

        <input type="file" onChange={handleFileChange} />

        {imagePreview && <img src={imagePreview} width="100" />}

        <button type="submit" disabled={loading}>
          {loading ? 'Adding...' : 'Add Product'}
        </button>
      </form>

      <Link to="/admin/dashboard">Back</Link>
    </div>
  );
}