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
          <Route path="/doctor/agenda" element={
            <DoctorAgenda 
              usuario={usuario}
            />
          } />
          <Route path="/admin/doctors" element={
            <AdminDoctors 
              usuario={usuario}
            />
          } />
          <Route path="/test/appointment" element={
            <TestAppointmentCreator />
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

// Componente de Onboarding para doctores
function DoctorOnboarding({ usuario }) {
  const [formData, setFormData] = useState({
    license_number: '',
    license_state: '',
    specialty: '',
    years_experience: '',
    city: '',
    bank_account: '',
    accept_terms: false
  });
  
  const [files, setFiles] = useState({
    id_document: null,
    selfie_photo: null,
    profile_photo: null
  });
  
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Estados de México para el dropdown
  const mexicanStates = [
    'Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche', 'Chiapas',
    'Chihuahua', 'Ciudad de México', 'Coahuila', 'Colima', 'Durango', 'Estado de México',
    'Guanajuato', 'Guerrero', 'Hidalgo', 'Jalisco', 'Michoacán', 'Morelos', 'Nayarit',
    'Nuevo León', 'Oaxaca', 'Puebla', 'Querétaro', 'Quintana Roo', 'San Luis Potosí',
    'Sinaloa', 'Sonora', 'Tabasco', 'Tamaulipas', 'Tlaxcala', 'Veracruz', 'Yucatán', 'Zacatecas'
  ];

  const specialties = [
    'Cardiología', 'Dermatología', 'Endocrinología', 'Gastroenterología', 'Ginecología',
    'Medicina General', 'Neurología', 'Oftalmología', 'Ortopedia', 'Pediatría',
    'Psiquiatría', 'Radiología', 'Urología', 'Otra'
  ];

  // Redirect if not logged in as doctor
  if (!usuario || usuario.role !== 'doctor') {
    return <Navigate to="/doctor/login" replace />;
  }

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: null
      }));
    }
  };

  const handleFileChange = (e, fileType) => {
    const file = e.target.files[0];
    
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
      if (!allowedTypes.includes(file.type)) {
        setErrors(prev => ({
          ...prev,
          [fileType]: 'Solo se permiten archivos JPG y PNG'
        }));
        return;
      }
      
      // Validate file size (2MB max)
      const maxSize = 2 * 1024 * 1024;
      if (file.size > maxSize) {
        setErrors(prev => ({
          ...prev,
          [fileType]: 'El archivo debe ser menor a 2MB'
        }));
        return;
      }
      
      setFiles(prev => ({
        ...prev,
        [fileType]: file
      }));
      
      // Clear error
      setErrors(prev => ({
        ...prev,
        [fileType]: null
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    // Required fields validation
    Object.keys(formData).forEach(key => {
      if (key !== 'accept_terms' && !formData[key]) {
        newErrors[key] = 'Este campo es obligatorio';
      }
    });
    
    if (!formData.accept_terms) {
      newErrors.accept_terms = 'Debe aceptar los términos y condiciones';
    }
    
    // Files validation
    Object.keys(files).forEach(fileType => {
      if (!files[fileType]) {
        newErrors[fileType] = 'Este archivo es obligatorio';
      }
    });
    
    // Years experience validation
    if (formData.years_experience && (isNaN(formData.years_experience) || formData.years_experience < 1)) {
      newErrors.years_experience = 'Debe ser un número mayor a 0';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    
    try {
      const formDataToSend = new FormData();
      
      // Add form fields
      Object.keys(formData).forEach(key => {
        formDataToSend.append(key, formData[key]);
      });
      
      // Add user ID
      formDataToSend.append('user_id', usuario.id);
      
      // Add files
      Object.keys(files).forEach(fileType => {
        if (files[fileType]) {
          formDataToSend.append(fileType, files[fileType]);
        }
      });
      
      const response = await axios.post(`${API_BASE_URL}/api/doctor/onboarding`, formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      toast.success('Onboarding completado exitosamente. Su perfil está en revisión.');
      
      // Redirect to dashboard after success
      setTimeout(() => {
        window.location.href = '/doctor';
      }, 2000);
      
    } catch (error) {
      console.error('Error en onboarding:', error);
      const errorMessage = error.response?.data?.detail || 'Error al enviar el formulario';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="mx-auto h-24 w-24 bg-blue-900 rounded-full flex items-center justify-center mb-4 overflow-hidden">
            <img 
              src="https://customer-assets.emergentagent.com/job_docflix/artifacts/237vo3vb_file_0000000017e861f795c3385995927028.png" 
              alt="DOC" 
              className="h-16 w-auto"
            />
          </div>
          <h1 className="text-3xl font-bold text-blue-900 mb-2">
            Registro Profesional de Médicos
          </h1>
          <p className="text-blue-600">
            Complete su información para verificación y activación de su cuenta profesional
          </p>
        </div>

        {/* Form */}
        <Card className="bg-white/90 backdrop-blur-sm border-blue-200">
          <CardHeader>
            <CardTitle className="text-blue-900 text-xl">
              Información Profesional
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* License Information */}
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="license_number" className="text-blue-900">Número de Cédula Profesional *</Label>
                  <Input
                    id="license_number"
                    name="license_number"
                    type="text"
                    value={formData.license_number}
                    onChange={handleInputChange}
                    className={`border-blue-200 focus:ring-2 focus:ring-blue-500 ${errors.license_number ? 'border-red-500' : ''}`}
                    placeholder="Ej: 1234567"
                  />
                  {errors.license_number && (
                    <p className="text-red-500 text-sm mt-1">{errors.license_number}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="license_state" className="text-blue-900">Estado de Expedición *</Label>
                  <select
                    id="license_state"
                    name="license_state"
                    value={formData.license_state}
                    onChange={handleInputChange}
                    className={`w-full border-blue-200 rounded-md focus:ring-2 focus:ring-blue-500 p-2 ${errors.license_state ? 'border-red-500' : ''}`}
                  >
                    <option value="">Seleccionar estado</option>
                    {mexicanStates.map(state => (
                      <option key={state} value={state}>{state}</option>
                    ))}
                  </select>
                  {errors.license_state && (
                    <p className="text-red-500 text-sm mt-1">{errors.license_state}</p>
                  )}
                </div>
              </div>

              {/* Specialty and Experience */}
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="specialty" className="text-blue-900">Especialidad *</Label>
                  <select
                    id="specialty"
                    name="specialty"
                    value={formData.specialty}
                    onChange={handleInputChange}
                    className={`w-full border-blue-200 rounded-md focus:ring-2 focus:ring-blue-500 p-2 ${errors.specialty ? 'border-red-500' : ''}`}
                  >
                    <option value="">Seleccionar especialidad</option>
                    {specialties.map(specialty => (
                      <option key={specialty} value={specialty}>{specialty}</option>
                    ))}
                  </select>
                  {errors.specialty && (
                    <p className="text-red-500 text-sm mt-1">{errors.specialty}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="years_experience" className="text-blue-900">Años de Experiencia *</Label>
                  <Input
                    id="years_experience"
                    name="years_experience"
                    type="number"
                    min="1"
                    value={formData.years_experience}
                    onChange={handleInputChange}
                    className={`border-blue-200 focus:ring-2 focus:ring-blue-500 ${errors.years_experience ? 'border-red-500' : ''}`}
                    placeholder="Ej: 5"
                  />
                  {errors.years_experience && (
                    <p className="text-red-500 text-sm mt-1">{errors.years_experience}</p>
                  )}
                </div>
              </div>

              {/* City */}
              <div>
                <Label htmlFor="city" className="text-blue-900">Ciudad de Práctica *</Label>
                <Input
                  id="city"
                  name="city"
                  type="text"
                  value={formData.city}
                  onChange={handleInputChange}
                  className={`border-blue-200 focus:ring-2 focus:ring-blue-500 ${errors.city ? 'border-red-500' : ''}`}
                  placeholder="Ej: Ciudad de México"
                />
                {errors.city && (
                  <p className="text-red-500 text-sm mt-1">{errors.city}</p>
                )}
              </div>

              {/* Bank Account */}
              <div>
                <Label htmlFor="bank_account" className="text-blue-900">Cuenta Bancaria (CLABE) *</Label>
                <Input
                  id="bank_account"
                  name="bank_account"
                  type="text"
                  value={formData.bank_account}
                  onChange={handleInputChange}
                  className={`border-blue-200 focus:ring-2 focus:ring-blue-500 ${errors.bank_account ? 'border-red-500' : ''}`}
                  placeholder="18 dígitos CLABE"
                  maxLength="18"
                />
                {errors.bank_account && (
                  <p className="text-red-500 text-sm mt-1">{errors.bank_account}</p>
                )}
              </div>

              {/* File Uploads */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-blue-900">Documentos Requeridos</h3>
                
                {/* ID Document */}
                <div>
                  <Label htmlFor="id_document" className="text-blue-900">Documento de Identidad (INE/Pasaporte) *</Label>
                  <Input
                    id="id_document"
                    name="id_document"
                    type="file"
                    accept=".jpg,.jpeg,.png"
                    onChange={(e) => handleFileChange(e, 'id_document')}
                    className={`border-blue-200 focus:ring-2 focus:ring-blue-500 ${errors.id_document ? 'border-red-500' : ''}`}
                  />
                  {errors.id_document && (
                    <p className="text-red-500 text-sm mt-1">{errors.id_document}</p>
                  )}
                </div>

                {/* Selfie Photo */}
                <div>
                  <Label htmlFor="selfie_photo" className="text-blue-900">Foto Selfie con Documento *</Label>
                  <Input
                    id="selfie_photo"
                    name="selfie_photo"
                    type="file"
                    accept=".jpg,.jpeg,.png"
                    onChange={(e) => handleFileChange(e, 'selfie_photo')}
                    className={`border-blue-200 focus:ring-2 focus:ring-blue-500 ${errors.selfie_photo ? 'border-red-500' : ''}`}
                  />
                  {errors.selfie_photo && (
                    <p className="text-red-500 text-sm mt-1">{errors.selfie_photo}</p>
                  )}
                </div>

                {/* Profile Photo */}
                <div>
                  <Label htmlFor="profile_photo" className="text-blue-900">Foto de Perfil Profesional *</Label>
                  <Input
                    id="profile_photo"
                    name="profile_photo"
                    type="file"
                    accept=".jpg,.jpeg,.png"
                    onChange={(e) => handleFileChange(e, 'profile_photo')}
                    className={`border-blue-200 focus:ring-2 focus:ring-blue-500 ${errors.profile_photo ? 'border-red-500' : ''}`}
                  />
                  {errors.profile_photo && (
                    <p className="text-red-500 text-sm mt-1">{errors.profile_photo}</p>
                  )}
                </div>
              </div>

              {/* Terms and Conditions */}
              <div className="flex items-start space-x-3">
                <input
                  type="checkbox"
                  id="accept_terms"
                  name="accept_terms"
                  checked={formData.accept_terms}
                  onChange={handleInputChange}
                  className="mt-1"
                />
                <Label htmlFor="accept_terms" className="text-blue-900 text-sm">
                  Acepto los términos y condiciones, políticas de privacidad y código de ética profesional de DOC MEDICAL SERVICE *
                </Label>
              </div>
              {errors.accept_terms && (
                <p className="text-red-500 text-sm">{errors.accept_terms}</p>
              )}

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3"
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Enviando...
                  </div>
                ) : (
                  'Completar Registro Profesional'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Info Footer */}
        <div className="text-center mt-8">
          <p className="text-sm text-blue-600">
            Su información será verificada por nuestro equipo en un plazo de 24-48 horas.
            Recibirá una notificación por email sobre el estado de su verificación.
          </p>
        </div>
      </div>
    </div>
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
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [pendingAppointments, setPendingAppointments] = useState([]);
  const [acceptedAppointments, setAcceptedAppointments] = useState([]);
  const [showAppointmentModal, setShowAppointmentModal] = useState(false);
  const [currentAppointment, setCurrentAppointment] = useState(null);
  const [patientHistory, setPatientHistory] = useState(null);
  const [showPatientHistory, setShowPatientHistory] = useState(false);

  useEffect(() => {
    const fetchDoctorProfile = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/api/doctor/profile/${usuario.id}`);
        setDoctorProfile(response.data);
      } catch (error) {
        console.error('Error fetching doctor profile:', error);
        // If no profile exists, redirect to onboarding
        if (error.response?.status === 404) {
          window.location.href = '/doctor/onboarding';
        }
      } finally {
        setLoading(false);
      }
    };

    if (usuario) {
      fetchDoctorProfile();
    }
  }, [usuario]);

  // Poll for pending appointments when doctor is available
  useEffect(() => {
    let intervalId;
    
    if (doctorProfile?.available && doctorProfile?.verification_status === 'approved') {
      const pollPendingAppointments = async () => {
        try {
          const response = await axios.get(`${API_BASE_URL}/api/doctor/appointments/pending/${usuario.id}`);
          const newPending = response.data;
          
          // Show modal for new appointments
          if (newPending.length > 0 && !showAppointmentModal) {
            setCurrentAppointment(newPending[0]); // Show first pending
            setShowAppointmentModal(true);
          }
          
          setPendingAppointments(newPending);
        } catch (error) {
          console.error('Error fetching pending appointments:', error);
        }
      };

      // Poll every 5 seconds when available
      intervalId = setInterval(pollPendingAppointments, 5000);
      pollPendingAppointments(); // Initial call
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [doctorProfile?.available, showAppointmentModal, usuario.id]);

  // Fetch accepted appointments
  useEffect(() => {
    const fetchAcceptedAppointments = async () => {
      if (doctorProfile?.verification_status === 'approved') {
        try {
          const response = await axios.get(`${API_BASE_URL}/api/doctor/appointments/accepted/${usuario.id}`);
          setAcceptedAppointments(response.data);
        } catch (error) {
          console.error('Error fetching accepted appointments:', error);
        }
      }
    };

    fetchAcceptedAppointments();
  }, [doctorProfile, usuario.id]);

  const toggleDoctorStatus = async () => {
    if (!doctorProfile || doctorProfile.verification_status !== 'approved') {
      toast.error('Solo doctores verificados pueden cambiar su disponibilidad');
      return;
    }

    setToggling(true);
    
    try {
      const formData = new FormData();
      formData.append('user_id', usuario.id);
      
      const response = await axios.patch(`${API_BASE_URL}/api/doctor/status`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      setDoctorProfile(prev => ({
        ...prev,
        available: response.data.available,
        last_online_at: response.data.last_online_at
      }));
      
      toast.success(response.data.message);
      
    } catch (error) {
      console.error('Error al cambiar estado:', error);
      const errorMessage = error.response?.data?.detail || 'Error al cambiar estado';
      toast.error(errorMessage);
    } finally {
      setToggling(false);
    }
  };

  const handleAppointmentAction = async (appointmentId, action) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/doctor/appointments/${appointmentId}/action`, {
        action: action,
        doctor_id: usuario.id
      });

      if (action === 'accept') {
        toast.success('Cita aceptada exitosamente');
        // Refresh accepted appointments
        const acceptedResponse = await axios.get(`${API_BASE_URL}/api/doctor/appointments/accepted/${usuario.id}`);
        setAcceptedAppointments(acceptedResponse.data);
      } else {
        toast.success('Cita rechazada');
      }

      // Close modal and clear current appointment
      setShowAppointmentModal(false);
      setCurrentAppointment(null);

    } catch (error) {
      console.error('Error handling appointment:', error);
      toast.error(error.response?.data?.detail || 'Error procesando la cita');
    }
  };

  const handleShowPatientHistory = async (patientId) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/patient/history/${patientId}`);
      setPatientHistory(response.data);
      setShowPatientHistory(true);
    } catch (error) {
      console.error('Error fetching patient history:', error);
      toast.error('Error cargando historial del paciente');
    }
  };

  const startVideoCall = (jitsiRoom) => {
    const videoUrl = `https://meet.jit.si/${jitsiRoom}`;
    window.open(videoUrl, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-blue-600">Cargando perfil...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100">
      {/* Navigation Header */}
      <nav className="bg-white/90 backdrop-blur-md border-b border-blue-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              {/* Avatar arriba a la izquierda */}
              <div className="relative">
                <Avatar className="h-12 w-12 ring-2 ring-blue-200">
                  <AvatarImage 
                    src={doctorProfile?.profile_photo_url || '/placeholder-doctor.jpg'} 
                    alt={usuario.nombre} 
                  />
                  <AvatarFallback className="bg-blue-100 text-blue-600 text-sm font-semibold">
                    {usuario.nombre.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                {/* Status indicator on avatar */}
                {doctorProfile?.verification_status === 'approved' && (
                  <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${
                    doctorProfile?.available ? 'bg-green-500' : 'bg-gray-400'
                  }`}></div>
                )}
              </div>
              
              <div>
                <img 
                  src="https://customer-assets.emergentagent.com/job_docflix/artifacts/237vo3vb_file_0000000017e861f795c3385995927028.png" 
                  alt="DOC" 
                  className="h-8 w-auto"
                />
              </div>
              <h1 className="text-xl font-bold text-blue-900 tracking-tight">
                MEDICAL SERVICE - DOCTOR
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-blue-900 font-medium">
                {usuario.nombre}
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Verification Status Banner */}
        {doctorProfile && doctorProfile.verification_status !== 'approved' && (
          <div className="mb-8">
            {doctorProfile.verification_status === 'pending' && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-center">
                  <Clock className="h-6 w-6 text-yellow-600 mr-3" />
                  <div>
                    <h3 className="text-yellow-800 font-semibold">
                      Verificación en Proceso
                    </h3>
                    <p className="text-yellow-600">
                      Tu verificación está en revisión. Aún no puedes activarte.
                    </p>
                  </div>
                </div>
              </div>
            )}
            {doctorProfile.verification_status === 'rejected' && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center">
                  <Shield className="h-6 w-6 text-red-600 mr-3" />
                  <div>
                    <h3 className="text-red-800 font-semibold">
                      Verificación Rechazada
                    </h3>
                    <p className="text-red-600">
                      Tu verificación fue rechazada. Contacta a soporte para más información.
                    </p>
                    <Button 
                      onClick={() => window.location.href = '/doctor/onboarding'}
                      className="mt-2 bg-red-600 hover:bg-red-700 text-white"
                    >
                      Actualizar Información
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Header con Estado y Toggle Grande */}
        <div className="mb-8">
          <Card className="bg-white/90 backdrop-blur-sm border-blue-200">
            <CardContent className="p-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-6">
                  <div className="text-center">
                    <h2 className="text-3xl font-bold text-blue-900 mb-2">
                      Estado Actual
                    </h2>
                    <div className="flex items-center justify-center space-x-2 mb-4">
                      <div className={`w-3 h-3 rounded-full ${
                        doctorProfile?.verification_status === 'approved' && doctorProfile?.available 
                          ? 'bg-green-500' 
                          : 'bg-gray-400'
                      }`}></div>
                      <span className={`text-lg font-semibold ${
                        doctorProfile?.verification_status === 'approved' && doctorProfile?.available 
                          ? 'text-green-700' 
                          : 'text-gray-600'
                      }`}>
                        {doctorProfile?.verification_status === 'approved' 
                          ? (doctorProfile?.available ? 'En Línea' : 'Desconectado')
                          : 'Verificación Requerida'
                        }
                      </span>
                    </div>
                    {doctorProfile?.last_online_at && (
                      <p className="text-sm text-blue-500">
                        Última conexión: {new Date(doctorProfile.last_online_at).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>

                {/* Toggle Grande */}
                <div className="text-center">
                  <Button
                    onClick={toggleDoctorStatus}
                    disabled={
                      doctorProfile?.verification_status !== 'approved' || 
                      toggling
                    }
                    className={`
                      px-8 py-4 text-lg font-semibold rounded-xl transition-all duration-300
                      ${doctorProfile?.verification_status === 'approved'
                        ? (doctorProfile?.available 
                          ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg hover:shadow-xl' 
                          : 'bg-green-500 hover:bg-green-600 text-white shadow-lg hover:shadow-xl'
                        )
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      }
                    `}
                  >
                    {toggling ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                        Cambiando...
                      </div>
                    ) : (
                      doctorProfile?.verification_status === 'approved'
                        ? (doctorProfile?.available ? 'Desactivarme' : 'Activarme')
                        : 'Verificación Requerida'
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tarjetas de Información */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Próximas citas de hoy */}
          <Card className="bg-white/90 backdrop-blur-sm border-blue-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-blue-900 flex items-center text-lg">
                <Clock className="h-5 w-5 mr-2" />
                Próximas Citas Hoy
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center">
                <p className="text-3xl font-bold text-blue-600 mb-2">{acceptedAppointments.length}</p>
                <p className="text-sm text-blue-500">
                  {doctorProfile?.available ? 'Citas confirmadas' : 'Actívate para recibir citas'}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Cola de solicitudes - Solo si está disponible */}
          {doctorProfile?.available && (
            <Card className="bg-white/90 backdrop-blur-sm border-blue-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-blue-900 flex items-center text-lg">
                  <User className="h-5 w-5 mr-2" />
                  Cola de Solicitudes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center">
                  <p className="text-3xl font-bold text-green-600 mb-2">{pendingAppointments.length}</p>
                  <p className="text-sm text-green-500">
                    {pendingAppointments.length > 0 ? 'Pacientes esperando' : 'Sin solicitudes'}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Rating */}
          <Card className="bg-white/90 backdrop-blur-sm border-blue-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-blue-900 flex items-center text-lg">
                <Star className="h-5 w-5 mr-2" />
                Calificación
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center">
                <p className="text-3xl font-bold text-yellow-600 mb-2">
                  {doctorProfile?.rating || 5.0}
                </p>
                <div className="flex justify-center">
                  {[1,2,3,4,5].map(star => (
                    <Star key={star} className="h-4 w-4 text-yellow-500 fill-current" />
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Total Consultas */}
          <Card className="bg-white/90 backdrop-blur-sm border-blue-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-blue-900 flex items-center text-lg">
                <Heart className="h-5 w-5 mr-2" />
                Total Consultas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center">
                <p className="text-3xl font-bold text-blue-600 mb-2">0</p>
                <p className="text-sm text-blue-500">Pacientes atendidos</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Citas Aceptadas - Solo si hay alguna */}
        {acceptedAppointments.length > 0 && (
          <div className="mb-8">
            <h3 className="text-2xl font-bold text-blue-900 mb-6">Citas Confirmadas</h3>
            <div className="grid gap-4">
              {acceptedAppointments.map((appointment) => (
                <Card key={appointment.id} className="bg-white/90 backdrop-blur-sm border-blue-200">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="bg-blue-100 rounded-full w-12 h-12 flex items-center justify-center">
                          <User className="h-6 w-6 text-blue-600" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-blue-900">
                            {appointment.patient_name.split(' ')[0]} {appointment.patient_name.split(' ')[1]?.[0]}***
                          </h4>
                          <p className="text-blue-600 text-sm">{appointment.reason}</p>
                          <p className="text-blue-500 text-xs">
                            {appointment.language} • {appointment.estimated_duration} min
                          </p>
                        </div>
                      </div>
                      <div className="flex space-x-3">
                        <Button
                          onClick={() => startVideoCall(appointment.jitsi_room)}
                          className="bg-green-600 hover:bg-green-700 text-white"
                        >
                          <Video className="h-4 w-4 mr-2" />
                          Iniciar Video
                        </Button>
                        <Button
                          onClick={() => handleShowPatientHistory(appointment.patient_id)}
                          variant="outline"
                          className="text-blue-600 border-blue-600 hover:bg-blue-50"
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          Historial
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Accesos Rápidos */}
        <div className="mb-8">
          <h3 className="text-2xl font-bold text-blue-900 mb-6">Accesos Rápidos</h3>
          <div className="grid md:grid-cols-3 gap-6">
            {/* Agenda */}
            <Card className="bg-white/90 backdrop-blur-sm border-blue-200 hover:shadow-lg transition-all duration-300 cursor-pointer">
              <CardContent className="p-6 text-center">
                <div className="bg-blue-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                  <Clock className="h-8 w-8 text-blue-600" />
                </div>
                <h4 className="text-lg font-semibold text-blue-900 mb-2">Agenda</h4>
                <p className="text-blue-600 text-sm mb-4">
                  Gestiona tus horarios y citas programadas
                </p>
                <Button 
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={() => toast.info('Funcionalidad en desarrollo')}
                >
                  Ver Agenda
                </Button>
              </CardContent>
            </Card>

            {/* Pacientes */}
            <Card className="bg-white/90 backdrop-blur-sm border-blue-200 hover:shadow-lg transition-all duration-300 cursor-pointer">
              <CardContent className="p-6 text-center">
                <div className="bg-green-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                  <User className="h-8 w-8 text-green-600" />
                </div>
                <h4 className="text-lg font-semibold text-blue-900 mb-2">Pacientes</h4>
                <p className="text-blue-600 text-sm mb-4">
                  Historial médico y datos de pacientes
                </p>
                <Button 
                  className="bg-green-600 hover:bg-green-700 text-white"
                  onClick={() => toast.info('Funcionalidad en desarrollo')}
                >
                  Ver Pacientes
                </Button>
              </CardContent>
            </Card>

            {/* Recetas */}
            <Card className="bg-white/90 backdrop-blur-sm border-blue-200 hover:shadow-lg transition-all duration-300 cursor-pointer">
              <CardContent className="p-6 text-center">
                <div className="bg-purple-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                  <FileText className="h-8 w-8 text-purple-600" />
                </div>
                <h4 className="text-lg font-semibold text-blue-900 mb-2">Recetas</h4>
                <p className="text-blue-600 text-sm mb-4">
                  Genera y gestiona recetas digitales
                </p>
                <Button 
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                  onClick={() => toast.info('Funcionalidad en desarrollo')}
                >
                  Ver Recetas
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Information Footer */}
        {doctorProfile?.verification_status === 'approved' && !doctorProfile?.available && (
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="p-6 text-center">
              <h4 className="text-blue-900 font-semibold mb-2">¿Listo para atender pacientes?</h4>
              <p className="text-blue-600 mb-4">
                Activa tu estado para comenzar a recibir solicitudes de consulta
              </p>
              <Button 
                onClick={toggleDoctorStatus}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                Activarme Ahora
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Modal de Solicitud de Cita */}
        <Dialog open={showAppointmentModal} onOpenChange={setShowAppointmentModal}>
          <DialogContent className="bg-white border-blue-200 max-w-md">
            <DialogHeader>
              <DialogTitle className="text-blue-900 flex items-center">
                <User className="h-6 w-6 mr-2" />
                Nueva Solicitud de Cita
              </DialogTitle>
            </DialogHeader>
            {currentAppointment && (
              <div className="space-y-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="font-medium text-blue-900">Paciente:</p>
                      <p className="text-blue-600">
                        {currentAppointment.patient_name.split(' ')[0]} {currentAppointment.patient_name.split(' ')[1]?.[0]}***
                      </p>
                    </div>
                    <div>
                      <p className="font-medium text-blue-900">Idioma:</p>
                      <p className="text-blue-600">{currentAppointment.language}</p>
                    </div>
                    <div>
                      <p className="font-medium text-blue-900">Tiempo estimado:</p>
                      <p className="text-blue-600">{currentAppointment.estimated_duration} minutos</p>
                    </div>
                    <div>
                      <p className="font-medium text-blue-900">Hora:</p>
                      <p className="text-blue-600">
                        {new Date(currentAppointment.start_at).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="font-medium text-blue-900 mb-2">Motivo de la consulta:</p>
                  <p className="text-blue-600 bg-gray-50 p-3 rounded border">
                    {currentAppointment.reason}
                  </p>
                </div>

                <div className="flex space-x-3 pt-4">
                  <Button
                    onClick={() => handleAppointmentAction(currentAppointment.id, 'accept')}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                  >
                    <Check className="h-4 w-4 mr-2" />
                    Aceptar
                  </Button>
                  <Button
                    onClick={() => handleAppointmentAction(currentAppointment.id, 'reject')}
                    variant="outline"
                    className="flex-1 text-red-600 border-red-600 hover:bg-red-50"
                  >
                    Rechazar
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Modal de Historial del Paciente */}
        <Dialog open={showPatientHistory} onOpenChange={setShowPatientHistory}>
          <DialogContent className="bg-white border-blue-200 max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-blue-900 flex items-center">
                <FileText className="h-6 w-6 mr-2" />
                Historial del Paciente
              </DialogTitle>
            </DialogHeader>
            {patientHistory && (
              <div className="space-y-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-blue-900 mb-2">Información del Paciente</h3>
                  <p className="text-blue-600">
                    <strong>Nombre:</strong> {patientHistory.patient_name}
                  </p>
                  <p className="text-blue-600">
                    <strong>Email:</strong> {patientHistory.patient_email}
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-blue-900 mb-4">Citas Anteriores</h3>
                  {patientHistory.appointments.length > 0 ? (
                    <div className="space-y-3">
                      {patientHistory.appointments.map((apt) => (
                        <div key={apt.id} className="border border-gray-200 p-3 rounded-lg">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium text-blue-900">{apt.reason}</p>
                              <p className="text-sm text-blue-600">
                                {new Date(apt.date).toLocaleDateString()} • {apt.duration} min
                              </p>
                            </div>
                            <Badge 
                              className={`${
                                apt.status === 'done' 
                                  ? 'bg-green-100 text-green-700' 
                                  : 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {apt.status === 'done' ? 'Completada' : 'Cancelada'}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-4">
                      No hay citas anteriores registradas
                    </p>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

// Componente de prueba para crear citas
function TestAppointmentCreator() {
  const [formData, setFormData] = useState({
    patient_name: '',
    reason: '',
    language: 'Español',
    estimated_duration: 30
  });
  const [creating, setCreating] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setCreating(true);

    try {
      const formDataToSend = new FormData();
      Object.keys(formData).forEach(key => {
        formDataToSend.append(key, formData[key]);
      });

      const response = await axios.post(`${API_BASE_URL}/api/appointments/create`, formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      toast.success('Cita creada exitosamente y asignada a doctor disponible');
      
      // Reset form
      setFormData({
        patient_name: '',
        reason: '',
        language: 'Español',
        estimated_duration: 30
      });

    } catch (error) {
      console.error('Error creating appointment:', error);
      toast.error(error.response?.data?.detail || 'Error creando la cita');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100 py-12 px-4">
      <div className="max-w-md mx-auto">
        <Card className="bg-white/90 backdrop-blur-sm border-blue-200">
          <CardHeader>
            <CardTitle className="text-blue-900 text-center">
              Crear Cita de Prueba
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="patient_name">Nombre del Paciente</Label>
                <Input
                  id="patient_name"
                  value={formData.patient_name}
                  onChange={(e) => setFormData({...formData, patient_name: e.target.value})}
                  placeholder="Juan Pérez García"
                  required
                />
              </div>

              <div>
                <Label htmlFor="reason">Motivo de la Consulta</Label>
                <textarea
                  id="reason"
                  value={formData.reason}
                  onChange={(e) => setFormData({...formData, reason: e.target.value})}
                  placeholder="Dolor de cabeza persistente desde hace 3 días..."
                  className="w-full p-2 border border-blue-200 rounded-md focus:ring-2 focus:ring-blue-500"
                  rows="3"
                  required
                />
              </div>

              <div>
                <Label htmlFor="language">Idioma</Label>
                <select
                  id="language"
                  value={formData.language}
                  onChange={(e) => setFormData({...formData, language: e.target.value})}
                  className="w-full p-2 border border-blue-200 rounded-md focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Español">Español</option>
                  <option value="English">English</option>
                </select>
              </div>

              <div>
                <Label htmlFor="estimated_duration">Duración Estimada (minutos)</Label>
                <Input
                  id="estimated_duration"
                  type="number"
                  value={formData.estimated_duration}
                  onChange={(e) => setFormData({...formData, estimated_duration: parseInt(e.target.value)})}
                  min="15"
                  max="60"
                  required
                />
              </div>

              <Button
                type="submit"
                disabled={creating}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                {creating ? 'Creando...' : 'Crear Cita'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="mt-6 text-center">
          <p className="text-sm text-blue-600">
            Esta página es solo para pruebas. La cita se asignará automáticamente al primer doctor disponible.
          </p>
          <a href="/doctor/login" className="text-blue-700 underline">
            Ir al login de doctores
          </a>
        </div>
      </div>
    </div>
  );
}

// Componente de administración para doctores
function AdminDoctors({ usuario }) {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);

  // Redirect if not admin
  if (!usuario || usuario.role !== 'admin') {
    return <Navigate to="/app" replace />;
  }

  useEffect(() => {
    fetchDoctors();
  }, []);

  const fetchDoctors = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/admin/doctors`);
      setDoctors(response.data);
    } catch (error) {
      console.error('Error fetching doctors:', error);
      toast.error('Error al cargar doctores');
    } finally {
      setLoading(false);
    }
  };

  const updateVerificationStatus = async (doctorId, status) => {
    setUpdating(doctorId);
    
    try {
      await axios.put(`${API_BASE_URL}/api/admin/doctors/${doctorId}/verification`, {
        verification_status: status
      });
      
      // Update local state
      setDoctors(prev => prev.map(doctor => 
        doctor.id === doctorId 
          ? { ...doctor, verification_status: status }
          : doctor
      ));
      
      toast.success(`Doctor ${status === 'approved' ? 'aprobado' : 'rechazado'} exitosamente`);
      
    } catch (error) {
      console.error('Error updating verification:', error);
      toast.error('Error al actualizar verificación');
    } finally {
      setUpdating(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-blue-600">Cargando doctores...</p>
        </div>
      </div>
    );
  }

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
                MEDICAL SERVICE - ADMIN
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-blue-900 font-medium">
                {usuario.nombre} (Admin)
              </span>
              <Button 
                onClick={() => window.location.href = '/'}
                variant="ghost" 
                className="text-blue-900 hover:bg-blue-50"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Volver
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Admin Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-blue-900 mb-2">
            Administración de Doctores
          </h2>
          <p className="text-blue-600">
            Gestione la verificación y aprobación de doctores registrados
          </p>
        </div>

        {/* Statistics */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-white/90 backdrop-blur-sm border-blue-200">
            <CardHeader>
              <CardTitle className="text-blue-900 text-lg">Total Doctores</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-blue-600">{doctors.length}</p>
            </CardContent>
          </Card>

          <Card className="bg-white/90 backdrop-blur-sm border-blue-200">
            <CardHeader>
              <CardTitle className="text-blue-900 text-lg">Pendientes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-yellow-600">
                {doctors.filter(d => d.verification_status === 'pending').length}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/90 backdrop-blur-sm border-blue-200">
            <CardHeader>
              <CardTitle className="text-blue-900 text-lg">Aprobados</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-green-600">
                {doctors.filter(d => d.verification_status === 'approved').length}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Doctors Table */}
        <Card className="bg-white/90 backdrop-blur-sm border-blue-200">
          <CardHeader>
            <CardTitle className="text-blue-900 text-xl">Lista de Doctores</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-blue-200">
                <thead className="bg-blue-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-blue-900 uppercase tracking-wider">
                      Doctor
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-blue-900 uppercase tracking-wider">
                      Especialidad
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-blue-900 uppercase tracking-wider">
                      Ciudad
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-blue-900 uppercase tracking-wider">
                      Estado
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-blue-900 uppercase tracking-wider">
                      Registro
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-blue-900 uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-blue-100">
                  {doctors.map((doctor) => (
                    <tr key={doctor.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-blue-900">
                            {doctor.user_name}
                          </div>
                          <div className="text-sm text-blue-500">
                            {doctor.user_email}
                          </div>
                          <div className="text-xs text-blue-400">
                            Cédula: {doctor.license_number}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-blue-900">{doctor.specialty}</div>
                        <div className="text-sm text-blue-500">{doctor.years_experience} años exp.</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-blue-900">{doctor.city}</div>
                        <div className="text-sm text-blue-500">{doctor.license_state}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge 
                          className={`${
                            doctor.verification_status === 'approved'
                              ? 'bg-green-100 text-green-800 border-green-200'
                              : doctor.verification_status === 'pending'
                              ? 'bg-yellow-100 text-yellow-800 border-yellow-200'
                              : 'bg-red-100 text-red-800 border-red-200'
                          }`}
                        >
                          {doctor.verification_status === 'approved' && 'Aprobado'}
                          {doctor.verification_status === 'pending' && 'Pendiente'}
                          {doctor.verification_status === 'rejected' && 'Rechazado'}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-500">
                        {new Date(doctor.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <Button
                            onClick={() => updateVerificationStatus(doctor.id, 'approved')}
                            disabled={updating === doctor.id || doctor.verification_status === 'approved'}
                            className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 text-xs"
                          >
                            {updating === doctor.id ? '...' : 'Aprobar'}
                          </Button>
                          <Button
                            onClick={() => updateVerificationStatus(doctor.id, 'rejected')}
                            disabled={updating === doctor.id || doctor.verification_status === 'rejected'}
                            className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 text-xs"
                          >
                            {updating === doctor.id ? '...' : 'Rechazar'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {doctors.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-blue-500">No hay doctores registrados.</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default App;