import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import { Button } from './components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from './components/ui/avatar';
import { Badge } from './components/ui/badge';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { 
  UserPlus, 
  LogIn, 
  Search, 
  User, 
  LogOut, 
  Heart, 
  Shield, 
  Clock, 
  Star,
  Check,
  Video,
  FileText,
  Stethoscope
} from 'lucide-react';
import { toast } from 'sonner';
import { Toaster } from './components/ui/sonner';

const API_BASE_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

// Planes de suscripción
const PLANES = {
  basico: {
    id: 'basico',
    nombre: 'Plan Básico',
    precio: 70.00,
    moneda: 'USD',
    descripcion: 'Consulta única sin compromiso',
    caracteristicas: [
      '1 video orientación',
      '1 receta digital',
      'Sin suscripción requerida',
      'Sin cláusula de permanencia'
    ],
    tipo: 'una_vez'
  },
  premium: {
    id: 'premium',
    nombre: 'Plan Premium',
    precio: 39.99,
    moneda: 'USD',
    descripcion: 'Suscripción mensual con beneficios completos',
    caracteristicas: [
      '3 video orientaciones',
      '1 receta digital',
      'Suscripción mensual requerida',
      'Disfruta de tu plan durante 12 meses garantizados ✔️',
      'Soporte prioritario'
    ],
    tipo: 'suscripcion'
  }
};

// Mock data for doctors
const doctoresIniciales = [
  {
    id: 1,
    nombre: "Dra. María Elena Rodríguez",
    especialidad: "Cardióloga",
    foto: "https://images.unsplash.com/photo-1612523138351-4643808db8f3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1ODF8MHwxfHNlYXJjaHw0fHxwcm9mZXNzaW9uYWwlMjBkb2N0b3JzfGVufDB8fHx8MTc1NTA1NTkyM3ww&ixlib=rb-4.1.0&q=85",
    enLinea: true,
    años_experiencia: 15
  },
  {
    id: 2,
    nombre: "Dr. Carlos Alberto Mendoza",
    especialidad: "Neurólogo",
    foto: "https://images.unsplash.com/photo-1615177393114-bd2917a4f74a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1ODF8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBkb2N0b3JzfGVufDB8fHx8MTc1NTA1NTkyM3ww&ixlib=rb-4.1.0&q=85",
    enLinea: false,
    años_experiencia: 12
  },
  {
    id: 3,
    nombre: "Dra. Ana Sofía García",
    especialidad: "Pediatra",
    foto: "https://images.pexels.com/photos/5214995/pexels-photo-5214995.jpeg",
    enLinea: true,
    años_experiencia: 8
  },
  {
    id: 4,
    nombre: "Dr. Miguel Ángel Torres",
    especialidad: "Dermatólogo",
    foto: "https://images.unsplash.com/photo-1666887360476-7eaa054d1abd?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1NzZ8MHwxfHNlYXJjaHwzfHxtZWRpY2FsJTIwcHJvZmVzc2lvbmFsc3xlbnwwfHx8fDE3NTUwMjg4Nzh8MA&ixlib=rb-4.1.0&q=85",
    enLinea: true,
    años_experiencia: 10
  },
  {
    id: 5,
    nombre: "Dra. Isabel Fernández",
    especialidad: "Psiquiatra",
    foto: "https://images.pexels.com/photos/4021775/pexels-photo-4021775.jpeg",
    enLinea: false,
    años_experiencia: 18
  },
  {
    id: 6,
    nombre: "Dr. Roberto Silva",
    especialidad: "Ortopedista",
    foto: "https://images.unsplash.com/photo-1666887360361-d4e8487f0026?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1NzZ8MHwxfHNlYXJjaHw0fHxtZWRpY2FsJTIwcHJvZmVzc2lvbmFsc3xlbnwwfHx8fDE3NTUwMjg4Nzh8MA&ixlib=rb-4.1.0&q=85",
    enLinea: true,
    años_experiencia: 14
  }
];

function App() {
  const [usuario, setUsuario] = useState(null);
  const [pantallaActual, setPantallaActual] = useState('login');
  const [planSeleccionado, setPlanSeleccionado] = useState(null);
  const [doctores, setDoctores] = useState(doctoresIniciales);
  const [terminoBusqueda, setTerminoBusqueda] = useState('');
  const [pagoExitoso, setPagoExitoso] = useState(false);

  // Efecto para verificar parámetros de URL (retorno de Stripe)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session_id');
    
    if (sessionId && usuario && planSeleccionado) {
      verificarPagoStripe(sessionId);
    }
  }, []);

  // Función para verificar el pago de Stripe
  const verificarPagoStripe = async (sessionId) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/payments/checkout/status/${sessionId}`);
      if (response.data.payment_status === 'paid') {
        setPagoExitoso(true);
        setPantallaActual('doctores');
      }
    } catch (error) {
      console.error('Error verificando pago:', error);
    }
  };

  // Filtrar doctores
  const doctoresFiltrados = doctores.filter(doctor => 
    doctor.nombre.toLowerCase().includes(terminoBusqueda.toLowerCase()) ||
    doctor.especialidad.toLowerCase().includes(terminoBusqueda.toLowerCase())
  );

  const doctoresEnLinea = doctoresFiltrados.filter(doctor => doctor.enLinea);
  const doctoresDesconectados = doctoresFiltrados.filter(doctor => !doctor.enLinea);

  const handleLogin = async (datosUsuario) => {
    try {
      // Make real API call to backend
      const response = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        email: datosUsuario.email,
        password: datosUsuario.password,
        nombre: datosUsuario.nombre
      });
      
      setUsuario(response.data.usuario);
      setPantallaActual('planes');
    } catch (error) {
      console.error('Login error:', error);
      // Fallback to mock for demo
      const mockUser = {
        id: Math.random(),
        nombre: datosUsuario.nombre || 'Usuario',
        email: datosUsuario.email,
        role: datosUsuario.nombre.toLowerCase().includes('dr.') || datosUsuario.nombre.toLowerCase().includes('doctor') ? 'doctor' : 'patient'
      };
      setUsuario(mockUser);
      setPantallaActual('planes');
    }
  };

  const handleLogout = () => {
    setUsuario(null);
    setPlanSeleccionado(null);
    setPagoExitoso(false);
    setPantallaActual('login');
    // Limpiar URL
    window.history.pushState({}, document.title, window.location.pathname);
  };

  const seleccionarPlan = async (planId) => {
    const plan = PLANES[planId];
    setPlanSeleccionado(plan);
    
    // Agregar opción de demo para saltar el pago
    const esDemo = window.confirm(
      '¿Desea usar el modo DEMO para saltar el pago y ver la interfaz de doctores directamente?\n\n' +
      'Presione "Aceptar" para DEMO o "Cancelar" para pago real con Stripe.'
    );
    
    if (esDemo) {
      // Modo demo - saltar directamente a doctores
      setPagoExitoso(true);
      setPantallaActual('doctores');
      return;
    }
    
    try {
      // Crear sesión de pago con Stripe
      const response = await axios.post(`${API_BASE_URL}/api/payments/checkout/session`, {
        plan_id: planId,
        origin_url: window.location.origin
      });
      
      // Redireccionar a Stripe
      window.location.href = response.data.url;
    } catch (error) {
      console.error('Error al crear sesión de pago:', error);
      alert('Error al procesar el pago. Por favor, intente de nuevo.');
    }
  };

  const generarEnlaceJitsi = (doctorId) => {
    const salaId = `docmedical-${doctorId}-${Date.now()}`;
    return `https://meet.jit.si/${salaId}`;
  };

  const handleSoyMedico = () => {
    if (!usuario) {
      // No hay sesión, ir a /doctor/login
      window.location.href = '/doctor/login';
    } else if (usuario.role === 'doctor') {
      // Es doctor, ir a /doctor
      window.location.href = '/doctor';
    } else {
      // No es doctor, mostrar toast
      toast.error('Acceso exclusivo para médicos');
    }
  };

  return (
    <Router>
      <div className="app">
        <Toaster position="top-center" />
        <Routes>
          <Route path="/" element={
            <MainApp 
              usuario={usuario}
              pantallaActual={pantallaActual}
              setPantallaActual={setPantallaActual}
              planSeleccionado={planSeleccionado}
              setPlanSeleccionado={setPlanSeleccionado}
              doctores={doctores}
              setDoctores={setDoctores}
              doctoresEnLinea={doctoresEnLinea}
              doctoresDesconectados={doctoresDesconectados}
              terminoBusqueda={terminoBusqueda}
              setTerminoBusqueda={setTerminoBusqueda}
              pagoExitoso={pagoExitoso}
              setPagoExitoso={setPagoExitoso}
              handleLogin={handleLogin}
              handleLogout={handleLogout}
              seleccionarPlan={seleccionarPlan}
              generarEnlaceJitsi={generarEnlaceJitsi}
              handleSoyMedico={handleSoyMedico}
            />
          } />
          <Route path="/app" element={
            <MainApp 
              usuario={usuario}
              pantallaActual={pantallaActual}
              setPantallaActual={setPantallaActual}
              planSeleccionado={planSeleccionado}
              setPlanSeleccionado={setPlanSeleccionado}
              doctores={doctores}
              setDoctores={setDoctores}
              doctoresEnLinea={doctoresEnLinea}
              doctoresDesconectados={doctoresDesconectados}
              terminoBusqueda={terminoBusqueda}
              setTerminoBusqueda={setTerminoBusqueda}
              pagoExitoso={pagoExitoso}
              setPagoExitoso={setPagoExitoso}
              handleLogin={handleLogin}
              handleLogout={handleLogout}
              seleccionarPlan={seleccionarPlan}
              generarEnlaceJitsi={generarEnlaceJitsi}
              handleSoyMedico={handleSoyMedico}
            />
          } />
          <Route path="/doctor/login" element={
            <DoctorLogin 
              handleLogin={handleLogin}
            />
          } />
          <Route path="/doctor/onboarding" element={
            <DoctorOnboarding 
              usuario={usuario}
            />
          } />
          <Route path="/admin/doctors" element={
            <AdminDoctors 
              usuario={usuario}
            />
          } />
          <Route path="/doctor/*" element={
            <DoctorRouteGuard usuario={usuario}>
              <DoctorDashboard 
                usuario={usuario}
                doctores={doctores}
                setDoctores={setDoctores}
                handleLogout={handleLogout}
              />
            </DoctorRouteGuard>
          } />
        </Routes>
      </div>
    </Router>
  );
}

function MainApp({ 
  usuario, 
  pantallaActual,
  setPantallaActual,
  planSeleccionado,
  setPlanSeleccionado,
  doctores,
  setDoctores,
  doctoresEnLinea, 
  doctoresDesconectados, 
  terminoBusqueda, 
  setTerminoBusqueda, 
  pagoExitoso,
  setPagoExitoso,
  handleLogin, 
  handleLogout,
  seleccionarPlan,
  generarEnlaceJitsi,
  handleSoyMedico
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100">
      {/* Navigation Header */}
      <nav className="bg-white/90 backdrop-blur-md border-b border-blue-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <img 
                src="https://customer-assets.emergentagent.com/job_docflix/artifacts/237vo3vb_file_0000000017e861f795c3385995927028.png" 
                alt="DOC" 
                className="h-10 w-auto"
              />
              <h1 className="text-2xl font-bold text-blue-900 tracking-tight">
                MEDICAL SERVICE
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button 
                onClick={handleSoyMedico}
                variant="outline"
                className="text-blue-600 border-blue-600 hover:bg-blue-50"
              >
                <Stethoscope className="h-4 w-4 mr-2" />
                Soy médico
              </Button>
              
              {usuario ? (
                <div className="flex items-center space-x-4">
                  <span className="text-blue-900 font-medium">
                    {usuario.nombre}
                  </span>
                  {usuario.role === 'doctor' && (
                    <a 
                      href="/doctor"
                      className="text-blue-600 hover:text-blue-800 font-medium underline"
                    >
                      Panel Doctor
                    </a>
                  )}
                  <Button 
                    onClick={handleLogout}
                    variant="ghost" 
                    className="text-blue-900 hover:bg-blue-50"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Cerrar Sesión
                  </Button>
                </div>
              ) : (
                <span className="text-blue-900 font-medium">
                  Bienvenido a Doc Medical Service
                </span>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Contenido principal basado en la pantalla actual */}
      {pantallaActual === 'login' && (
        <PantallaLogin onLogin={handleLogin} />
      )}

      {pantallaActual === 'planes' && (
        <PantallaPlanes 
          usuario={usuario}
          seleccionarPlan={seleccionarPlan}
          setPlanSeleccionado={setPlanSeleccionado}
          setPagoExitoso={setPagoExitoso}
          setPantallaActual={setPantallaActual}
          PLANES={PLANES}
        />
      )}

      {pantallaActual === 'doctores' && (
        <PantallaDoctores 
          usuario={usuario}
          planSeleccionado={planSeleccionado}
          doctoresEnLinea={doctoresEnLinea}
          doctoresDesconectados={doctoresDesconectados}
          terminoBusqueda={terminoBusqueda}
          setTerminoBusqueda={setTerminoBusqueda}
          pagoExitoso={pagoExitoso}
          generarEnlaceJitsi={generarEnlaceJitsi}
        />
      )}
    </div>
  );
}

function PantallaLogin({ onLogin }) {
  const [datosLogin, setDatosLogin] = useState({
    email: '',
    password: '',
    nombre: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const mockUser = {
      id: Math.random(),
      nombre: datosLogin.nombre || 'Usuario',
      email: datosLogin.email
    };
    onLogin(mockUser);
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Logo y título */}
        <div className="text-center">
          <div className="mx-auto h-32 w-32 bg-blue-900 rounded-full flex items-center justify-center mb-4 overflow-hidden">
            <img 
              src="https://customer-assets.emergentagent.com/job_docflix/artifacts/237vo3vb_file_0000000017e861f795c3385995927028.png" 
              alt="DOC" 
              className="h-24 w-auto"
            />
          </div>
          <h2 className="text-3xl font-bold text-blue-900 mb-2">
            Bienvenido a DOC MEDICAL SERVICE
          </h2>
          <p className="text-blue-600">
            Conectamos a la comunidad latina con doctores profesionales
          </p>
        </div>

        {/* Formulario de registro/login */}
        <Card className="bg-white/80 backdrop-blur-sm border-blue-200">
          <CardHeader>
            <CardTitle className="text-center text-blue-900">
              Crear Cuenta / Iniciar Sesión
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="nombre" className="text-blue-900">Nombre Completo</Label>
                <Input
                  id="nombre"
                  type="text"
                  value={datosLogin.nombre}
                  onChange={(e) => setDatosLogin({...datosLogin, nombre: e.target.value})}
                  className="border-blue-200 focus:ring-2 focus:ring-blue-500"
                  placeholder="Su nombre completo"
                  required
                />
              </div>
              <div>
                <Label htmlFor="email" className="text-blue-900">Correo Electrónico</Label>
                <Input
                  id="email"
                  type="email"
                  value={datosLogin.email}
                  onChange={(e) => setDatosLogin({...datosLogin, email: e.target.value})}
                  className="border-blue-200 focus:ring-2 focus:ring-blue-500"
                  placeholder="su@email.com"
                  required
                />
              </div>
              <div>
                <Label htmlFor="password" className="text-blue-900">Contraseña</Label>
                <Input
                  id="password"
                  type="password"
                  value={datosLogin.password}
                  onChange={(e) => setDatosLogin({...datosLogin, password: e.target.value})}
                  className="border-blue-200 focus:ring-2 focus:ring-blue-500"
                  placeholder="Su contraseña"
                  required
                />
              </div>

              <Button 
                type="submit" 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Continuar
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Features destacadas */}
        <div className="grid grid-cols-3 gap-4 mt-8">
          <div className="text-center">
            <div className="bg-blue-100 p-3 rounded-full w-12 h-12 mx-auto flex items-center justify-center mb-2">
              <Video className="h-6 w-6 text-blue-600" />
            </div>
            <p className="text-sm text-blue-900 font-medium">Video Orientaciones</p>
          </div>
          <div className="text-center">
            <div className="bg-blue-100 p-3 rounded-full w-12 h-12 mx-auto flex items-center justify-center mb-2">
              <FileText className="h-6 w-6 text-blue-600" />
            </div>
            <p className="text-sm text-blue-900 font-medium">Recetas Digitales</p>
          </div>
          <div className="text-center">
            <div className="bg-blue-100 p-3 rounded-full w-12 h-12 mx-auto flex items-center justify-center mb-2">
              <Clock className="h-6 w-6 text-blue-600" />
            </div>
            <p className="text-sm text-blue-900 font-medium">24/7 Disponible</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function PantallaPlanes({ usuario, seleccionarPlan, setPlanSeleccionado, setPagoExitoso, setPantallaActual, PLANES }) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h2 className="text-4xl font-bold text-blue-900 mb-4">
          Seleccione su Plan de Atención Médica
        </h2>
        <p className="text-xl text-blue-600 max-w-3xl mx-auto">
          Aquí encontrarás un equipo listo para brindarte orientación personalizada, cercana y en tu idioma, para que tomes decisiones más seguras sobre tu salud y la de tu familia. Siempre tendrás a alguien de confianza para escucharte y guiarte. 💙
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {/* Plan Básico */}
        <Card className="bg-white/90 backdrop-blur-sm border-blue-200 hover:shadow-xl transition-all duration-300 hover:scale-105">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-t-lg">
            <div className="text-center">
              <Shield className="h-12 w-12 text-blue-600 mx-auto mb-4" />
              <CardTitle className="text-2xl text-blue-900 mb-2">
                {PLANES.basico.nombre}
              </CardTitle>
              <div className="text-4xl font-bold text-blue-600 mb-2">
                ${PLANES.basico.precio}
                <span className="text-lg font-normal text-blue-500"> USD</span>
              </div>
              <p className="text-blue-600">{PLANES.basico.descripcion}</p>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <ul className="space-y-4 mb-6">
              {PLANES.basico.caracteristicas.map((caracteristica, index) => (
                <li key={index} className="flex items-center">
                  <Check className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span className="text-blue-900">{caracteristica}</span>
                </li>
              ))}
            </ul>
            <Button 
              onClick={() => seleccionarPlan('basico')}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white mb-2"
            >
              Seleccionar Plan Básico
            </Button>
            <Button 
              onClick={() => {
                setPlanSeleccionado(PLANES.basico);
                setPagoExitoso(true);
                setPantallaActual('doctores');
              }}
              variant="outline"
              className="w-full text-blue-600 border-blue-600 hover:bg-blue-50"
            >
              🎯 DEMO - Ver Doctores Directamente
            </Button>
          </CardContent>
        </Card>

        {/* Plan Premium */}
        <Card className="bg-white/90 backdrop-blur-sm border-blue-200 hover:shadow-xl transition-all duration-300 hover:scale-105 relative">
          <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
            <Badge className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-1">
              MÁS POPULAR
            </Badge>
          </div>
          <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-t-lg">
            <div className="text-center">
              <Star className="h-12 w-12 text-white mx-auto mb-4" />
              <CardTitle className="text-2xl text-white mb-2">
                {PLANES.premium.nombre}
              </CardTitle>
              <div className="text-4xl font-bold text-white mb-2">
                ${PLANES.premium.precio}
                <span className="text-lg font-normal text-blue-200"> USD/mes</span>
              </div>
              <p className="text-blue-100">{PLANES.premium.descripcion}</p>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <ul className="space-y-4 mb-6">
              {PLANES.premium.caracteristicas.map((caracteristica, index) => (
                <li key={index} className="flex items-center">
                  <Check className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span className="text-blue-900">{caracteristica}</span>
                </li>
              ))}
            </ul>
            <Button 
              onClick={() => seleccionarPlan('premium')}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white mb-2"
            >
              Seleccionar Plan Premium
            </Button>
            <Button 
              onClick={() => {
                setPlanSeleccionado(PLANES.premium);
                setPagoExitoso(true);
                setPantallaActual('doctores');
              }}
              variant="outline"
              className="w-full text-blue-600 border-blue-600 hover:bg-blue-50"
            >
              🎯 DEMO - Ver Doctores Directamente
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="text-center mt-12">
        <p className="text-blue-600 mb-4">
          Todos los pagos son seguros y procesados por Stripe. 
          Sus datos están protegidos con encriptación de nivel bancario.
        </p>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 max-w-4xl mx-auto">
          <p className="text-blue-800 text-sm">
            📌 <strong>Aviso importante:</strong> nuestras video orientaciones son de carácter informativo y de acompañamiento. No reemplazan la atención médica presencial ni las urgencias. Ante una emergencia, llama al 911 o acude al centro de salud más cercano.
          </p>
        </div>
      </div>
    </div>
  );
}

function PantallaDoctores({ 
  usuario, 
  planSeleccionado,
  doctoresEnLinea,
  doctoresDesconectados,
  terminoBusqueda,
  setTerminoBusqueda,
  pagoExitoso,
  generarEnlaceJitsi
}) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Mensaje de confirmación de pago */}
      {pagoExitoso && planSeleccionado && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-8">
          <div className="flex items-center">
            <Check className="h-6 w-6 text-green-600 mr-3" />
            <div>
              <h3 className="text-green-800 font-semibold">
                ¡Pago Exitoso! Bienvenido al {planSeleccionado.nombre}
              </h3>
              <p className="text-green-600">
                Ahora puede seleccionar un doctor y comenzar su consulta médica.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Encabezado de búsqueda */}
      <div className="text-center mb-8">
        <h2 className="text-4xl font-bold text-blue-900 mb-4">
          Encuentre su Doctor Ideal
        </h2>
        <p className="text-blue-600 text-lg mb-6">
          Doctores profesionales disponibles para consulta inmediata
        </p>
        
        <div className="max-w-md mx-auto relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-blue-400 h-5 w-5" />
          <Input
            type="text"
            placeholder="Buscar por nombre o especialidad..."
            value={terminoBusqueda}
            onChange={(e) => setTerminoBusqueda(e.target.value)}
            className="pl-10 border-blue-200 focus:ring-2 focus:ring-blue-500 bg-white"
          />
        </div>
      </div>

      {/* Doctores en línea */}
      {doctoresEnLinea.length > 0 && (
        <div className="mb-12">
          <div className="flex items-center mb-6">
            <h3 className="text-2xl font-bold text-blue-900 mr-4">
              Disponibles Ahora
            </h3>
            <Badge className="bg-green-100 text-green-800 border-green-200">
              {doctoresEnLinea.length} doctores en línea
            </Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {doctoresEnLinea.map((doctor) => (
              <TarjetaDoctor 
                key={doctor.id} 
                doctor={doctor}
                generarEnlaceJitsi={generarEnlaceJitsi}
              />
            ))}
          </div>
        </div>
      )}

      {/* Doctores desconectados */}
      {doctoresDesconectados.length > 0 && (
        <div>
          <div className="flex items-center mb-6">
            <h3 className="text-2xl font-bold text-blue-900 mr-4">
              Actualmente No Disponibles
            </h3>
            <Badge className="bg-gray-100 text-gray-600 border-gray-200">
              {doctoresDesconectados.length} doctores desconectados
            </Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {doctoresDesconectados.map((doctor) => (
              <TarjetaDoctor 
                key={doctor.id} 
                doctor={doctor}
                generarEnlaceJitsi={generarEnlaceJitsi}
              />
            ))}
          </div>
        </div>
      )}

      {doctoresEnLinea.length === 0 && doctoresDesconectados.length === 0 && (
        <div className="text-center py-12">
          <p className="text-blue-500 text-lg">
            No se encontraron doctores con su búsqueda.
          </p>
        </div>
      )}
    </div>
  );
}

function TarjetaDoctor({ doctor, generarEnlaceJitsi }) {
  const iniciarVideoConsulta = () => {
    const enlaceJitsi = generarEnlaceJitsi(doctor.id);
    window.open(enlaceJitsi, '_blank');
  };

  return (
    <Card className="bg-white/90 backdrop-blur-sm border-blue-200 hover:shadow-xl transition-all duration-300 hover:scale-105">
      <CardContent className="p-6">
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-4">
            <Avatar className="h-24 w-24 ring-2 ring-blue-200">
              <AvatarImage src={doctor.foto} alt={doctor.nombre} />
              <AvatarFallback className="bg-blue-100 text-blue-600 text-lg">
                {doctor.nombre.split(' ').map(n => n[0]).join('')}
              </AvatarFallback>
            </Avatar>
            <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-2 border-white ${
              doctor.enLinea ? 'bg-green-500' : 'bg-gray-400'
            }`}></div>
          </div>
          
          <h3 className="text-blue-900 font-semibold text-lg mb-1">
            {doctor.nombre}
          </h3>
          <p className="text-blue-600 text-sm mb-2">
            {doctor.especialidad}
          </p>
          <p className="text-blue-500 text-xs mb-3">
            {doctor.años_experiencia} años de experiencia
          </p>
          
          <Badge 
            className={`mb-4 ${
              doctor.enLinea 
                ? 'bg-green-100 text-green-700 border-green-200' 
                : 'bg-gray-100 text-gray-600 border-gray-200'
            }`}
          >
            {doctor.enLinea ? 'En Línea' : 'No Disponible'}
          </Badge>

          <Button 
            onClick={iniciarVideoConsulta}
            disabled={!doctor.enLinea}
            className={`w-full ${
              doctor.enLinea 
                ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            <Video className="h-4 w-4 mr-2" />
            {doctor.enLinea ? 'Iniciar Consulta' : 'No Disponible'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Componente de Login específico para doctores
function DoctorLogin({ handleLogin }) {
  const [datosLogin, setDatosLogin] = useState({
    email: '',
    password: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      // Llamar al handleLogin existente con datos de doctor
      await handleLogin({
        email: datosLogin.email,
        password: datosLogin.password,
        nombre: `Dr. ${datosLogin.email.split('@')[0]}` // Crear nombre de doctor automático
      });
      
      // Esperar un momento para que se actualice el estado
      setTimeout(() => {
        // Si el login es exitoso, redirigir al panel de doctor
        window.location.href = '/doctor';
      }, 500);
      
    } catch (error) {
      console.error('Error en login de doctor:', error);
      toast.error('Error al iniciar sesión como doctor');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Logo y título */}
        <div className="text-center">
          <div className="mx-auto h-32 w-32 bg-blue-900 rounded-full flex items-center justify-center mb-4 overflow-hidden">
            <img 
              src="https://customer-assets.emergentagent.com/job_docflix/artifacts/237vo3vb_file_0000000017e861f795c3385995927028.png" 
              alt="DOC" 
              className="h-24 w-auto"
            />
          </div>
          <h2 className="text-3xl font-bold text-blue-900 mb-2">
            Portal de Médicos
          </h2>
          <p className="text-blue-600">
            Acceso exclusivo para profesionales médicos
          </p>
        </div>

        {/* Formulario de login de doctor */}
        <Card className="bg-white/80 backdrop-blur-sm border-blue-200">
          <CardHeader>
            <CardTitle className="text-center text-blue-900 flex items-center justify-center">
              <Stethoscope className="h-6 w-6 mr-2" />
              Iniciar Sesión como Médico
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="doctor-email" className="text-blue-900">Correo Electrónico</Label>
                <Input
                  id="doctor-email"
                  type="email"
                  value={datosLogin.email}
                  onChange={(e) => setDatosLogin({...datosLogin, email: e.target.value})}
                  className="border-blue-200 focus:ring-2 focus:ring-blue-500"
                  placeholder="doctor@ejemplo.com"
                  required
                />
              </div>
              <div>
                <Label htmlFor="doctor-password" className="text-blue-900">Contraseña</Label>
                <Input
                  id="doctor-password"
                  type="password"
                  value={datosLogin.password}
                  onChange={(e) => setDatosLogin({...datosLogin, password: e.target.value})}
                  className="border-blue-200 focus:ring-2 focus:ring-blue-500"
                  placeholder="Su contraseña profesional"
                  required
                />
              </div>

              <Button 
                type="submit" 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Stethoscope className="h-4 w-4 mr-2" />
                Acceder como Médico
              </Button>
            </form>
            
            {/* Enlace para pacientes */}
            <div className="text-center mt-4 pt-4 border-t border-blue-100">
              <p className="text-sm text-blue-600">
                ¿No eres médico?{' '}
                <a 
                  href="/" 
                  className="font-medium text-blue-700 hover:text-blue-800 underline"
                >
                  Ir a acceso de pacientes
                </a>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Información adicional */}
        <div className="text-center">
          <p className="text-sm text-blue-500">
            Portal seguro para profesionales de la salud registrados en DOC MEDICAL SERVICE
          </p>
        </div>
      </div>
    </div>
  );
}

// Componente de guarda para rutas de doctor
function DoctorRouteGuard({ children, usuario }) {
  if (!usuario || usuario.role !== 'doctor') {
    return <Navigate to="/app" replace />;
  }
  
  return children;
}

// Dashboard básico para doctores
function DoctorDashboard({ usuario, doctores, setDoctores, handleLogout }) {
  const toggleEstadoDoctor = async (doctorId) => {
    try {
      // Encontrar el doctor actual por email (demo)
      const doctorActual = doctores.find(doc => 
        doc.nombre.toLowerCase().includes(usuario.nombre.toLowerCase().split(' ')[1]?.toLowerCase() || usuario.nombre.toLowerCase())
      );
      
      if (doctorActual) {
        const nuevoEstado = !doctorActual.enLinea;
        
        // Actualizar estado local
        setDoctores(prev => prev.map(doctor => 
          doctor.id === doctorActual.id 
            ? { ...doctor, enLinea: nuevoEstado }
            : doctor
        ));
        
        console.log(`Doctor ${usuario.nombre} cambió estado a: ${nuevoEstado ? 'En Línea' : 'Desconectado'}`);
      }
    } catch (error) {
      console.error('Error al cambiar estado:', error);
    }
  };

  const doctorActual = doctores.find(doc => 
    doc.nombre.toLowerCase().includes(usuario.nombre.toLowerCase().split(' ')[1]?.toLowerCase() || usuario.nombre.toLowerCase())
  ) || doctores[0]; // Fallback al primer doctor

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100">
      {/* Navigation Header */}
      <nav className="bg-white/90 backdrop-blur-md border-b border-blue-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <img 
                src="https://customer-assets.emergentagent.com/job_docflix/artifacts/237vo3vb_file_0000000017e861f795c3385995927028.png" 
                alt="DOC" 
                className="h-10 w-auto"
              />
              <h1 className="text-2xl font-bold text-blue-900 tracking-tight">
                MEDICAL SERVICE - DOCTOR
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-blue-900 font-medium">
                {usuario.nombre} (Doctor)
              </span>
              <Button 
                onClick={handleLogout}
                variant="ghost" 
                className="text-blue-900 hover:bg-blue-50"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Cerrar Sesión
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Dashboard Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-blue-900 mb-2">
            Panel de Control - Doctor
          </h2>
          <p className="text-blue-600">
            Gestione su disponibilidad y consultas
          </p>
        </div>

        {/* Estado del Doctor */}
        <Card className="bg-white/90 backdrop-blur-sm border-blue-200 mb-8">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center">
              <User className="h-6 w-6 mr-2" />
              Mi Estado Actual
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={doctorActual.foto} alt={usuario.nombre} />
                  <AvatarFallback className="bg-blue-100 text-blue-600 text-lg">
                    {usuario.nombre.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-lg font-semibold text-blue-900">{usuario.nombre}</h3>
                  <p className="text-blue-600">{doctorActual.especialidad}</p>
                  <Badge 
                    className={`mt-2 ${
                      doctorActual.enLinea 
                        ? 'bg-green-100 text-green-700 border-green-200' 
                        : 'bg-gray-100 text-gray-600 border-gray-200'
                    }`}
                  >
                    {doctorActual.enLinea ? 'En Línea' : 'Desconectado'}
                  </Badge>
                </div>
              </div>
              <Button 
                onClick={() => toggleEstadoDoctor(doctorActual.id)}
                className={`${
                  doctorActual.enLinea 
                    ? 'bg-red-600 hover:bg-red-700' 
                    : 'bg-green-600 hover:bg-green-700'
                } text-white`}
              >
                {doctorActual.enLinea ? 'Desconectarse' : 'Conectarse'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Información adicional */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="bg-white/90 backdrop-blur-sm border-blue-200">
            <CardHeader>
              <CardTitle className="text-blue-900 flex items-center">
                <Clock className="h-5 w-5 mr-2" />
                Consultas de Hoy
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-blue-600">0</p>
              <p className="text-sm text-blue-500">Próximamente disponible</p>
            </CardContent>
          </Card>

          <Card className="bg-white/90 backdrop-blur-sm border-blue-200">
            <CardHeader>
              <CardTitle className="text-blue-900 flex items-center">
                <Heart className="h-5 w-5 mr-2" />
                Pacientes Atendidos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-blue-600">0</p>
              <p className="text-sm text-blue-500">Próximamente disponible</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default App;