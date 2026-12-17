import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import { useLocation } from 'react-router-dom';
export default function Layout({ children }) {
  const { pathname } = useLocation();
  const isAppScreen = ['/login', '/signup', '/dashboard', '/bookmarks'].includes(pathname);
  return (
    <div style={{ display:'flex', flexDirection:'column', minHeight:'100vh' }}>
      <Navbar />
      <main style={{ flex:1 }}>{children}</main>
      {!isAppScreen && <Footer />}
    </div>
  );
}

