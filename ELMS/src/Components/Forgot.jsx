import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form'; // 1. Import useForm
import './Login.css';
import { getUsers, updateUserPasswordDB } from '../db';

const Forgot = () => {
  const navigate = useNavigate();
  
  // 2. Setup React Hook Form
  const { 
    register, 
    handleSubmit, 
    setError, 
    clearErrors,
    formState: { errors } 
  } = useForm();

  // --- STATE ---
  const [step, setStep] = useState(1); // 1: Username, 2: Password
  const [userId, setUserId] = useState(null);
  const [showPopup, setShowPopup] = useState(false);
  
  // Removed manual input states (usernameInput, newPass, confirmPass, errorMsg)

  // --- HANDLERS ---
  
  // Step 1: Check Username (Received data from RHF)
  const handleUserSubmit = async (data) => {
    const { username } = data;
    
    // Clear any previous manual errors
    clearErrors();

    const users = await getUsers();
    const foundUser = users.find(u => u.username === username);

    if (foundUser) {
      setUserId(foundUser.id); // Save User ID
      setStep(2); // Go to next step
    } else {
      // Set manual error using RHF
      setError("username", { 
        type: "manual", 
        message: "Username not found!" 
      });
    }
  };

  // Step 2: Update Password (Received data from RHF)
  const handleChangePassword = async (data) => {
    const { newPass, confirmPass } = data;

    // Manual validation for matching passwords
    if (newPass !== confirmPass) {
      setError("confirmPass", { 
        type: "manual", 
        message: "Passwords do not match!" 
      });
      return;
    }

    // Update in Database
    if (userId) {
      await updateUserPasswordDB(userId, newPass);
      setShowPopup(true); // Show Success Popup
    }
  };

  const handleClosePopup = () => {
    setShowPopup(false);
    navigate('/'); // Go back to Login
  };

  return (
    <div className="login-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f0f2f5' }}>
      <div className="login-box" style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '10px', width: '380px' }}>
        
        {/* --- STEP 1: USERNAME INPUT --- */}
        {step === 1 && (
          <>
            <h2>Reset Password</h2>
            <p style={{color:'#666', marginBottom:'20px'}}>Enter your username to find account.</p>
            
            <input 
              type="text" 
              placeholder="Enter Username"
              // RHF Register with Required Validation
              {...register("username", { required: "Please enter your username" })}
              style={{ padding: '12px', width: '100%', marginBottom: '10px', border:'1px solid #ddd', borderRadius:'6px' }} 
            />
            
            {/* Error Message from RHF */}
            {errors.username && <p style={{color: 'red', fontSize: '13px', marginBottom: '15px'}}>{errors.username.message}</p>}

            {/* Use handleSubmit to trigger validation and function */}
            <button className="login-btn" onClick={handleSubmit(handleUserSubmit)}>Submit</button>
          </>
        )}

        {/* --- STEP 2: NEW PASSWORD INPUTS --- */}
        {step === 2 && (
          <>
            <h2>Set New Password</h2>
            <p style={{color:'#666', marginBottom:'20px'}}>Create a new password.</p>
            
            <input 
              type="password" 
              placeholder="New Password" 
              // RHF Register
              {...register("newPass", { required: "Please enter new password" })}
              style={{ padding: '12px', width: '100%', marginBottom: '15px', border:'1px solid #ddd', borderRadius:'6px' }} 
            />
            {errors.newPass && <p style={{color: 'red', fontSize: '13px', marginBottom: '5px'}}>{errors.newPass.message}</p>}

            <input 
              type="password" 
              placeholder="Confirm Password" 
              // RHF Register
              {...register("confirmPass", { required: "Please confirm your password" })}
              style={{ padding: '12px', width: '100%', marginBottom: '10px', border:'1px solid #ddd', borderRadius:'6px' }} 
            />
            
            {/* Error Message for Confirm Password */}
            {errors.confirmPass && <p style={{color: 'red', fontSize: '13px', marginBottom: '15px'}}>{errors.confirmPass.message}</p>}

            <button className="login-btn" onClick={handleSubmit(handleChangePassword)}>Change Password</button>
          </>
        )}

        <div style={{ marginTop: '20px' }}>
            <Link to="/" style={{ color: '#6c63ff', textDecoration: 'none' }}>Back to Login</Link>
        </div>

      </div>

      {/* --- SUCCESS POPUP --- */}
      {showPopup && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <div style={{ background: 'white', padding: '30px', borderRadius: '10px', textAlign: 'center', width: '300px', boxShadow: '0 4px 15px rgba(0,0,0,0.2)' }}>
            <div style={{ fontSize: '50px', color: '#28c76f', marginBottom: '15px' }}>✓</div>
            <h3 style={{ margin: '0 0 10px', color: '#333' }}>Success!</h3>
            <p style={{ color: '#666', marginBottom: '25px' }}>Password changed successfully.</p>
            <button 
              className="login-btn" 
              onClick={handleClosePopup}
            >
              Go to Login
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default Forgot;