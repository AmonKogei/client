import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './index.css';
import App from './App';
import Admin from './Admin';

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
  <BrowserRouter>
    <Routes>
      {/* The Customer Storefront */}
      <Route path="/" element={<App />} />
      
      {/* The Admin Dashboard */}
      <Route path="/admin" element={<Admin />} />
    </Routes>
  </BrowserRouter>
);