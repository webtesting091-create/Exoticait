
import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Header from "./components/Header";
import Homepage from "./pages/Hompage";
import Footer from "./components/Footer";

function AppContent() {
  return (
    <>
      <Header />

      <Routes>
        {/* All WordPress pages */}
        <Route path="/" element={<Homepage />} />
      </Routes>
      <Footer/>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
