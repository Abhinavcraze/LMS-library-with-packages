import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form'; // 1. Import useForm
import './Login.css';
import LMSImage from '../assets/LMS.png'; 
import { getUsers } from '../db'; 

const Login = ({ setUser }) => {
  // 2. Setup React Hook Form
  const { register, handleSubmit, formState: { errors } } = useForm();
  
  // Removed manual useState for username/password
  const [dbUsers, setDbUsers] = useState([]); 
  const navigate = useNavigate();

  useEffect(() => {
    const loadUsers = async () => {
      const users = await getUsers();
      setDbUsers(users);
    };
    loadUsers();
  }, []);

  // 3. Update handler to receive data from handleSubmit
  const handleLogin = (data) => {
    const { username, password } = data;
    
    const foundUser = dbUsers.find(u => u.username === username && u.password === password);

    if (foundUser) {
      localStorage.setItem('libraryUser', JSON.stringify(foundUser));
      setUser(foundUser);
      navigate('/dashboard');
    } else {
      alert("Invalid Username or Password!");
    }
  };

  return (
    <div className="split-screen">
      <div className="left-pane">
        <img className="book-image" src={LMSImage} alt="Library" />
        <div className="welcome-text">
          <h2>Library Management System</h2>
          <p>Read.Learn.Grow</p>
        </div>
      </div>
      <div className="right-pane">
        <div className="login-box">
          <h2 className="logo-text">LMS</h2>
          <h2 className="form-title">Login</h2>
          
          {/* 4. Use handleSubmit in form tag */}
          <form onSubmit={handleSubmit(handleLogin)}>
            <div className="input-group">
              <label>Username</label>
              {/* 5. Use register instead of value/onChange */}
              <input 
                type="text" 
                {...register("username", { required: true })} 
              />
              {errors.username && <span style={{color: 'red', fontSize: '12px'}}>Username is required</span>}
            </div>
            <div className="input-group">
              <label>Password</label>
              <input 
                type="password" 
                {...register("password", { required: true })} 
              />
              {errors.password && <span style={{color: 'red', fontSize: '12px'}}>Password is required</span>}
            </div>

            <div className="forgot-pass">
              <Link to="/forgot">Forgot Password?</Link>
            </div>

            <button type="submit" className="login-btn">Log In</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;