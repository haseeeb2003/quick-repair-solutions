import React, { useState } from 'react';
import '../App.css';

const Form = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    category: '',
    message: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Form submitted:', formData);
  };

  return (
    <div className="form-wrapper">
      <div className="contact-header">
        <span className="contact-label">Get In Touch</span>
        <h1 className="contact-title">
          Let's Create <span id='hd'><b>Digital Magic</b> </span> Together
        </h1>
        <p className="contact-description">
          We value your time and strive to provide excellent customer service.
          Rest assured that your information will be handled with the utmost
          confidentiality and will only be used to assist you effectively.
        </p>
      </div>
      
      <div className="form-container">
      

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <input
              type="text"
              name="name"
              placeholder="Name"
              value={formData.name}
              onChange={handleChange}
            />
            <input
              type="email"
              name="email"
              placeholder="Email Id"
              value={formData.email}
              onChange={handleChange}
            />
          </div>

          <div className="form-row">
            <input
              type="tel"
              name="phone"
              placeholder="Phone No"
              value={formData.phone}
              onChange={handleChange}
            />
            <input
              type="text"
              name="subject"
              placeholder="Subject"
              value={formData.subject}
              onChange={handleChange}
            />
          </div>

          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            className="form-select"
          >
            <option value="">Please select an item in the list.</option>
            <option value="option1">Option 1</option>
            <option value="option2">Option 2</option>
            <option value="option3">Option 3</option>
          </select>

          <textarea
            name="message"
            placeholder="Message"
            value={formData.message}
            onChange={handleChange}
            rows={6}
          ></textarea>

          <button type="submit" className="submit-btn">Submit Here</button>
        </form>
      </div>
    </div>
  );
};

export default Form;
