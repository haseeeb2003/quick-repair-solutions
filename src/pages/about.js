import React from 'react';
import '../App.css';
const testimonials = [
    {
      id: 1,
      rating: 5,
      text: "Working with Alpha was a game-changer for our brand. Their dedication to understanding our needs and crafting a tailored digital strategy was impressive. The results spoke volumes, exceeding our expectations. Highly recommend!",
      author: "Anthony Lumberg",
      image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e"
    },
    {
      id: 2,
      rating: 5,
      text: "We partnered with Alpha for our website redesign, and it was a delight from start to finish. Their team's creativity, attention to detail, and seamless execution made the entire process a breeze. We're thrilled with the final product and the impact it's had on our business!",
      author: "Liza Rush",
      image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80"
    },
    {
      id: 3,
      rating: 5,
      text: "We partnered with Alpha for our website redesign, and it was a delight from start to finish. Their team's creativity, attention to detail, and seamless execution made the entire process a breeze. We're thrilled with the final product and the impact it's had on our business!",
      author: "Liza Rush",
      image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80"
    },
    {
      id: 4,
      rating: 5,
      text: "We partnered with Alpha for our website redesign, and it was a delight from start to finish. Their team's creativity, attention to detail, and seamless execution made the entire process a breeze. We're thrilled with the final product and the impact it's had on our business!",
      author: "Liza Rush",
      image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80"
    }
  ];
  

const About = () => {
  return (
    <div>
      {/* Creative Strategy Section */}
      <section className="creative-strategy">
        <div className="container">
          <h1>Empowering skilled hands</h1>
          <p className="str-subtitle">
            We believe every craftsperson deserves fair opportunities, flexible work, and the respect their expertise commands. Quick Repair Solutions connects talented professionals with customers who value quality workmanship.
          </p>

          <div className="image-grid">
            <div className="image-item">
              <img
                src="/images/herocont.webp"
                alt="Team collaboration"
                className="grid-image"
              />
            </div>
            <div className="image-item">
              <img
                src="/images/carpenter.jpg"
                alt="Digital strategy meeting"
                className="grid-image"
              />
            </div>
            <div className="image-item">
              <img
                src="/images/loginside.webp"
                alt="Business discussion"
                className="grid-image"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Our Story Section */}
      <section className="our-story">
      <div className="story-container">
               
        <div className="content">
          <div className="team-member left">
            <img 
              src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d" 
              alt="Team member" 
              className="team-member-image" 
            />
          </div>
          <div className="team-member right">
            <img 
              src="https://images.unsplash.com/photo-1494790108377-be9c29b29330" 
              alt="Team member" 
              className="team-member-image" 
            />
          </div>
          
          <h1>Built by workers, for workers</h1>
          
          <p className="description">
            The Purple has been on a relentless pursuit of excellence since 2000. 
            Founded by 1999, our agency was born out of a passion for innovation 
            and a commitment to crafting extraordinary digital experiences.
          </p>
          
          <div className="bottom-members">
            <div className="team-member left">
              <img 
                src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80" 
                alt="Team member" 
                className="team-member-image" 
              />
            </div>
            <div className="team-member right">
              <img 
                src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e" 
                alt="Team member" 
                className="team-member-image" 
              />
            </div>
          </div>
        </div>
      </div>
    </section>    
    
    <section className="our-mission">
        <div className="mission-container">
          <div className="mission-content">
            <span className="subtitle">Our Mission</span>
            <h2>Empowering Skilled Hands to Build Better Lives.</h2>
            <p className="mission-description">
              We aim to uplift hardworking individuals by transforming their skills into sustainable careers. Through our platform, laborers can showcase their expertise, connect with nearby clients, and earn more with dignity. Quick Repair Solutions helps bridge the gap between talent and opportunity in a growing digital economy.
            </p>
            <button className="services-button">Our Services</button>
          </div>
          <div className="mission-image">
            <img 
              src="/images/hands.jpg" 
              alt="Team working together" 
              className="main-image" 
            />
            <div className="color-block-hm"></div>
          </div>
        </div>
      </section>

      <section className="our-approach">
      <div className="approach-container">
      
          <img className="logo-sec" src="/Images/QRSdark.jpg" alt="Logo" />

        <h2>
          Our Promise to Workers
        </h2>
        <p className="approach-description">
          We commit to maintaining fair policies, listening to worker feedback, and continuously improving our platform to serve your needs. Your success is our success – when skilled professionals thrive, entire communities benefit.
        </p>
      </div>
    </section>

    <section className="testimonials">
      <div className="testimonials-container">
        <span className="subtitle">Testimonials</span>
        <h2>Hear from our happy clients</h2>
        
        <div className="testimonials-grid">
          {testimonials.map((testimonial) => (
            <div key={testimonial.id} className="testimonial-card">
              <div className="stars">
                {[...Array(testimonial.rating)].map((_, index) => (
                  <span key={index} className="star">★</span>
                ))}
              </div>
              <p className="testimonial-text">{testimonial.text}</p>
              <div className="author">
                <img 
                  src={testimonial.image} 
                  alt={testimonial.author} 
                  className="author-image"
                />
                <span className="author-name">{testimonial.author}</span>
              </div>
            </div>
          ))}
        </div>
        
        <div className="navigation">
          <button className="nav-button prev">←</button>
          <button className="nav-button next">→</button>
        </div>
      </div>
    </section>
    </div>
  );
};

export default About;
