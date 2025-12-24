import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import ReportDetails from './pages/ReportDetails';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gradient-to-br from-navy-900 via-marine-900 to-navy-900">
        <Header />
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/reports/:id" element={<ReportDetails />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
