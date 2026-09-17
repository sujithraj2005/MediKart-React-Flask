import React from "react";

export default function About() {
  return (
    <>
      <style>{`
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
          font-family: 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
        }

        header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px;
          background-color: #1e90ff;
          color: white;
        }

        header nav ul {
          list-style-type: none;
          display: flex;
          gap: 20px;
        }

        header nav ul li a {
          color: white;
          text-decoration: none;
          font-size: 1.2rem;
        }

        body {
          margin: 0;
          padding: 0;
          background-color: #f4f7fa;
          color: #333;
        }

        .container {
          max-width: 900px;
          margin: auto;
          padding: 40px 20px;
        }

        .about-title {
          font-size: 2.5rem;
          color: #2a6f97;
          margin-bottom: 10px;
        }

        .section-title {
          font-size: 1.5rem;
          color: #145374;
          margin-top: 40px;
        }

        p {
          font-size: 1.1rem;
          line-height: 1.7;
          margin: 15px 0;
        }

        ul {
          list-style: none;
          padding-left: 0;
        }

        a:hover {
          text-decoration: underline;
        }

        .highlight {
          font-weight: bold;
          color: #0077b6;
        }
      `}</style>

      <header>
        <div className="logo">
          <h1>Medikart</h1>
        </div>
        <nav>
          <ul>
            <li>
              <a href="/home">Home</a>
            </li>
            <li>
              <a href="/about">About Us</a>
            </li>
            <li>
              <a href="/cart">Cart</a>
            </li>
            <li>
              <a href="/orders">My Orders</a>
            </li>
            <li>
              <a href="/sell-back/new">Sell Back Medicine</a>
            </li>
            <li>
              <a href="/sell-back/history">Sell Back History</a>
            </li>
            <li>
              <a href="/profile">My Profile</a>
            </li>
            <li>
              <a href="/logout">Logout</a>
            </li>
          </ul>
        </nav>
      </header>

      <div className="container">
        <div className="about-title">About MediCart</div>
        <p>
          <span className="highlight">MediCart</span> is your trusted online medical store, dedicated to delivering
          healthcare products and essentials right to your doorstep. Our mission is simple: to make healthcare
          accessible, affordable, and convenient for everyone.
        </p>

        <div className="section-title">Who We Are</div>
        <p>
          We are a team of healthcare technology experts who believe that everyone deserves access to quality health
          products without hassle. From prescription medicines to wellness items, MediCart is built to serve every
          household with care and reliability.
        </p>

        <div className="section-title">What We Offer</div>
        <p>At MediCart, we provide a wide range of medical and wellness products including:</p>
        <ul>
          <li>Prescription &amp; Over-the-Counter Medicines</li>
          <li>Health Supplements &amp; Vitamins</li>
          <li>Personal Care &amp; Hygiene Products</li>
          <li>Medical Equipment &amp; Devices</li>
        </ul>

        <div className="section-title">Why Choose MediCart?</div>
        <ul>
          <li>Certified and genuine products</li>
          <li>Fast, reliable, and discreet delivery</li>
          <li>Licensed pharmacists and expert guidance</li>
          <li>User-friendly online experience</li>
          <li>Affordable pricing and regular offers</li>
        </ul>

        <div className="section-title">Our Mission</div>
        <p>
          To bring healthcare closer to every home, ensuring comfort, safety, and trust in every product we deliver. We
          aim to be your go-to platform for all health-related needs—anytime, anywhere.
        </p>
      </div>
    </>
  );
}

