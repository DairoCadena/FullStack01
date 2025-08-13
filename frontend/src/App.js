import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import { Button } from './components/ui/button';
import { Card, CardContent } from './components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from './components/ui/avatar';
import { Badge } from './components/ui/badge';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { UserPlus, LogIn, Search, User, Settings, LogOut } from 'lucide-react';

const API_BASE_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

// Mock data for initial development
const initialDoctors = [
  {
    id: 1,
    name: "Dr. Sarah Wilson",
    specialty: "Cardiologist",
    photo: "https://images.unsplash.com/photo-1612523138351-4643808db8f3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1ODF8MHwxfHNlYXJjaHw0fHxwcm9mZXNzaW9uYWwlMjBkb2N0b3JzfGVufDB8fHx8MTc1NTA1NTkyM3ww&ixlib=rb-4.1.0&q=85",
    isOnline: true
  },
  {
    id: 2,
    name: "Dr. Michael Chen",
    specialty: "Neurologist",
    photo: "https://images.unsplash.com/photo-1615177393114-bd2917a4f74a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1ODF8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBkb2N0b3JzfGVufDB8fHx8MTc1NTA1NTkyM3ww&ixlib=rb-4.1.0&q=85",
    isOnline: false
  },
  {
    id: 3,
    name: "Dr. Emily Rodriguez",
    specialty: "Pediatrician",
    photo: "https://images.pexels.com/photos/5214995/pexels-photo-5214995.jpeg",
    isOnline: true
  },
  {
    id: 4,
    name: "Dr. James Thompson",
    specialty: "Dermatologist",
    photo: "https://images.unsplash.com/photo-1666887360476-7eaa054d1abd?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1NzZ8MHwxfHNlYXJjaHwzfHxtZWRpY2FsJTIwcHJvZmVzc2lvbmFsc3xlbnwwfHx8fDE3NTUwMjg4Nzh8MA&ixlib=rb-4.1.0&q=85",
    isOnline: true
  },
  {
    id: 5,
    name: "Dr. Lisa Anderson",
    specialty: "Psychiatrist",
    photo: "https://images.pexels.com/photos/4021775/pexels-photo-4021775.jpeg",
    isOnline: false
  },
  {
    id: 6,
    name: "Dr. Robert Kim",
    specialty: "Orthopedic",
    photo: "https://images.unsplash.com/photo-1666887360361-d4e8487f0026?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1NzZ8MHwxfHNlYXJjaHw0fHxtZWRpY2FsJTIwcHJvZmVzc2lvbmFsc3xlbnwwfHx8fDE3NTUwMjg4Nzh8MA&ixlib=rb-4.1.0&q=85",
    isOnline: true
  },
  {
    id: 7,
    name: "Dr. Maria Garcia",
    specialty: "General Medicine",
    photo: "https://images.pexels.com/photos/33345143/pexels-photo-33345143.jpeg",
    isOnline: false
  },
  {
    id: 8,
    name: "Dr. David Johnson",
    specialty: "Emergency Medicine",
    photo: "https://images.pexels.com/photos/33345140/pexels-photo-33345140.jpeg",
    isOnline: true
  }
];

function App() {
  const [user, setUser] = useState(null);
  const [doctors, setDoctors] = useState(initialDoctors);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  // Filter doctors based on search term
  const filteredDoctors = doctors.filter(doctor => 
    doctor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doctor.specialty.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const onlineDoctors = filteredDoctors.filter(doctor => doctor.isOnline);
  const offlineDoctors = filteredDoctors.filter(doctor => !doctor.isOnline);

  // Mock login function
  const handleLogin = (userData) => {
    setUser(userData);
    setIsLoginOpen(false);
  };

  const handleLogout = () => {
    setUser(null);
  };

  // Toggle doctor online status (for doctor users)
  const toggleDoctorStatus = (doctorId) => {
    setDoctors(prev => prev.map(doctor => 
      doctor.id === doctorId 
        ? { ...doctor, isOnline: !doctor.isOnline }
        : doctor
    ));
  };

  return (
    <Router>
      <div className="app">
        <Routes>
          <Route path="/" element={
            <MainApp 
              user={user}
              doctors={doctors}
              filteredDoctors={filteredDoctors}
              onlineDoctors={onlineDoctors}
              offlineDoctors={offlineDoctors}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              isLoginOpen={isLoginOpen}
              setIsLoginOpen={setIsLoginOpen}
              handleLogin={handleLogin}
              handleLogout={handleLogout}
              toggleDoctorStatus={toggleDoctorStatus}
            />
          } />
        </Routes>
      </div>
    </Router>
  );
}

function MainApp({ 
  user, 
  doctors, 
  filteredDoctors, 
  onlineDoctors, 
  offlineDoctors, 
  searchTerm, 
  setSearchTerm, 
  isLoginOpen, 
  setIsLoginOpen, 
  handleLogin, 
  handleLogout,
  toggleDoctorStatus 
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Navigation Header */}
      <nav className="bg-black/20 backdrop-blur-md border-b border-white/10 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-white tracking-tight">
                MediConnect
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              {user ? (
                <div className="flex items-center space-x-4">
                  <span className="text-white font-medium">
                    {user.name} {user.role === 'doctor' && '(Doctor)'}
                  </span>
                  <Button 
                    onClick={handleLogout}
                    variant="ghost" 
                    className="text-white hover:bg-white/10"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Logout
                  </Button>
                </div>
              ) : (
                <Dialog open={isLoginOpen} onOpenChange={setIsLoginOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="text-white border-white/20 hover:bg-white/10">
                      <LogIn className="h-4 w-4 mr-2" />
                      Sign In
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="bg-slate-900 border-slate-700">
                    <DialogHeader>
                      <DialogTitle className="text-white">Sign In to MediConnect</DialogTitle>
                    </DialogHeader>
                    <LoginForm onLogin={handleLogin} />
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Search Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-8">
          <h2 className="text-4xl font-bold text-white mb-4">Find Your Doctor</h2>
          <p className="text-slate-300 text-lg mb-6">Connect with healthcare professionals instantly</p>
          
          <div className="max-w-md mx-auto relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-5 w-5" />
            <Input
              type="text"
              placeholder="Search doctors by name or specialty..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-white/10 border-white/20 text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Online Doctors Section */}
        {onlineDoctors.length > 0 && (
          <div className="mb-12">
            <div className="flex items-center mb-6">
              <h3 className="text-2xl font-bold text-white mr-4">Available Now</h3>
              <Badge variant="secondary" className="bg-green-500/20 text-green-400 border-green-500/30">
                {onlineDoctors.length} doctors online
              </Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {onlineDoctors.map((doctor) => (
                <DoctorCard 
                  key={doctor.id} 
                  doctor={doctor} 
                  user={user}
                  onToggleStatus={() => toggleDoctorStatus(doctor.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Offline Doctors Section */}
        {offlineDoctors.length > 0 && (
          <div>
            <div className="flex items-center mb-6">
              <h3 className="text-2xl font-bold text-white mr-4">Currently Offline</h3>
              <Badge variant="secondary" className="bg-slate-500/20 text-slate-400 border-slate-500/30">
                {offlineDoctors.length} doctors offline
              </Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {offlineDoctors.map((doctor) => (
                <DoctorCard 
                  key={doctor.id} 
                  doctor={doctor} 
                  user={user}
                  onToggleStatus={() => toggleDoctorStatus(doctor.id)}
                />
              ))}
            </div>
          </div>
        )}

        {filteredDoctors.length === 0 && (
          <div className="text-center py-12">
            <p className="text-slate-400 text-lg">No doctors found matching your search.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function DoctorCard({ doctor, user, onToggleStatus }) {
  const canToggleStatus = user && user.role === 'doctor' && user.id === doctor.id;

  return (
    <Card className="group bg-slate-800/50 border-slate-700/50 backdrop-blur-sm hover:bg-slate-700/50 transition-all duration-300 hover:scale-105 hover:shadow-2xl">
      <CardContent className="p-6">
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-4">
            <Avatar className="h-24 w-24 ring-2 ring-slate-600 group-hover:ring-slate-500 transition-all">
              <AvatarImage src={doctor.photo} alt={doctor.name} />
              <AvatarFallback className="bg-slate-600 text-white text-lg">
                {doctor.name.split(' ').map(n => n[0]).join('')}
              </AvatarFallback>
            </Avatar>
            <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-2 border-slate-800 ${
              doctor.isOnline ? 'bg-green-500' : 'bg-slate-500'
            }`}></div>
          </div>
          
          <h3 className="text-white font-semibold text-lg mb-1">{doctor.name}</h3>
          <p className="text-slate-400 text-sm mb-3">{doctor.specialty}</p>
          
          <Badge 
            variant={doctor.isOnline ? "default" : "secondary"}
            className={`mb-3 ${
              doctor.isOnline 
                ? 'bg-green-500/20 text-green-400 border-green-500/30' 
                : 'bg-slate-500/20 text-slate-400 border-slate-500/30'
            }`}
          >
            {doctor.isOnline ? 'Online' : 'Offline'}
          </Badge>

          {canToggleStatus ? (
            <Button 
              onClick={onToggleStatus}
              variant="outline"
              size="sm"
              className="w-full text-white border-slate-600 hover:bg-slate-700"
            >
              {doctor.isOnline ? 'Go Offline' : 'Go Online'}
            </Button>
          ) : (
            <Button 
              disabled={!doctor.isOnline}
              variant={doctor.isOnline ? "default" : "secondary"}
              size="sm"
              className={`w-full ${
                doctor.isOnline 
                  ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                  : 'bg-slate-600 text-slate-400 cursor-not-allowed'
              }`}
            >
              {doctor.isOnline ? 'Connect' : 'Unavailable'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function LoginForm({ onLogin }) {
  const [loginData, setLoginData] = useState({
    email: '',
    password: '',
    role: 'patient'
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    // Mock login - in real app, this would call the backend
    const mockUser = {
      id: Math.random(),
      name: loginData.role === 'doctor' ? 'Dr. John Doe' : 'Patient User',
      email: loginData.email,
      role: loginData.role
    };
    onLogin(mockUser);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Tabs value={loginData.role} onValueChange={(value) => setLoginData({...loginData, role: value})}>
        <TabsList className="grid w-full grid-cols-2 bg-slate-800">
          <TabsTrigger value="patient" className="text-white data-[state=active]:bg-slate-700">
            Patient
          </TabsTrigger>
          <TabsTrigger value="doctor" className="text-white data-[state=active]:bg-slate-700">
            Doctor
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="patient" className="space-y-4">
          <div>
            <Label htmlFor="email" className="text-white">Email</Label>
            <Input
              id="email"
              type="email"
              value={loginData.email}
              onChange={(e) => setLoginData({...loginData, email: e.target.value})}
              className="bg-slate-800 border-slate-600 text-white"
              placeholder="patient@example.com"
              required
            />
          </div>
          <div>
            <Label htmlFor="password" className="text-white">Password</Label>
            <Input
              id="password"
              type="password"
              value={loginData.password}
              onChange={(e) => setLoginData({...loginData, password: e.target.value})}
              className="bg-slate-800 border-slate-600 text-white"
              placeholder="Your password"
              required
            />
          </div>
        </TabsContent>
        
        <TabsContent value="doctor" className="space-y-4">
          <div>
            <Label htmlFor="doctor-email" className="text-white">Email</Label>
            <Input
              id="doctor-email"
              type="email"
              value={loginData.email}
              onChange={(e) => setLoginData({...loginData, email: e.target.value})}
              className="bg-slate-800 border-slate-600 text-white"
              placeholder="doctor@example.com"
              required
            />
          </div>
          <div>
            <Label htmlFor="doctor-password" className="text-white">Password</Label>
            <Input
              id="doctor-password"
              type="password"
              value={loginData.password}
              onChange={(e) => setLoginData({...loginData, password: e.target.value})}
              className="bg-slate-800 border-slate-600 text-white"
              placeholder="Your password"
              required
            />
          </div>
        </TabsContent>
      </Tabs>

      <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white">
        Sign In as {loginData.role === 'doctor' ? 'Doctor' : 'Patient'}
      </Button>
    </form>
  );
}

export default App;