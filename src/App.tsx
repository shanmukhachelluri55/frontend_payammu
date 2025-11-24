import { useEffect, useState } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import Login from './pages/Login';
// import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';


 
function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true); // To handle loading state
  const navigate = useNavigate();
 
  // Check if the user is logged in before the first render
  useEffect(() => {
    const userID = localStorage.getItem('userID');
    if (userID) {
      setIsAuthenticated(true); // If userID exists, set authenticated
    }
    setLoading(false); // Set loading to false once the check is complete
  }, []);
 
  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem('userID'); // Clear userID from localStorage
    setIsAuthenticated(false);
    navigate('/'); // Navigate to the login page
  };
 
  // Handle successful login
  const handleLoginSuccess = (userID:string,address:string,email:string,shopName:string) => {
    localStorage.setItem('userID', userID); // Store userID in localStorage
    localStorage.setItem('email', email); // Store userID in localStorage
    localStorage.setItem('address', address); // Store userID in localStorage
    localStorage.setItem('restaurant', shopName); // Store userID in localStorage
    setIsAuthenticated(true);
  };
 
  if (loading) {
    return (
    <div className="flex items-center justify-center min-h-screen">
    <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
  </div>
  )}
 
  // If the user is authenticated, show the Dashboard
  if (isAuthenticated) {
    return <Dashboard onLogout={handleLogout} />;
  }
 
  // If not authenticated, show the login route
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      <Routes>
        <Route
          path="/"
          element={
            <Login
              onRegisterClick={() => navigate('/register')}
              onForgotClick={() => navigate('/forgot-password')}
              onLoginSuccess={handleLoginSuccess} // Pass login success handler
            />
          }
        />
        {/* <Route
          path="/register"
          element={<Register onLoginClick={() => navigate('/')} />}
        /> */}
        <Route
          path="/forgot-password"
          element={<ForgotPassword onBackToLogin={() => navigate('/')} />}
        />
      </Routes>
    </div>
  );
}
 
export default App;