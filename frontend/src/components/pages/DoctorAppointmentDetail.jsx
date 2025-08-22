import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Alert, AlertDescription } from '../ui/alert';
import MedicalRecordForm from '../medical/MedicalRecordForm';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const DoctorAppointmentDetail = () => {
  const { id } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadAppointment = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${API}/appointments/${id}`);
        setAppointment(response.data);
      } catch (err) {
        console.error('Error loading appointment:', err);
        setError('No se pudo cargar la información de la cita');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      loadAppointment();
    }
  }, [id]);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const variants = {
      scheduled: 'default',
      completed: 'secondary',
      cancelled: 'destructive'
    };
    
    const labels = {
      scheduled: 'Programada',
      completed: 'Completada',
      cancelled: 'Cancelada'
    };

    return (
      <Badge variant={variants[status] || 'default'}>
        {labels[status] || status}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex justify-center items-center min-h-64">
          <div className="text-lg">Cargando información de la cita...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="container mx-auto p-6">
        <Alert>
          <AlertDescription>No se encontró información de la cita.</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Appointment Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Detalle de Cita</span>
            {getStatusBadge(appointment.status)}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h3 className="font-semibold text-sm text-gray-600">Paciente</h3>
              <p className="text-lg">{appointment.patient_name || `ID: ${appointment.patient_id}`}</p>
            </div>
            <div>
              <h3 className="font-semibold text-sm text-gray-600">Fecha y Hora</h3>
              <p className="text-lg">{formatDate(appointment.start_at)}</p>
            </div>
            <div>
              <h3 className="font-semibold text-sm text-gray-600">Duración</h3>
              <p className="text-lg">
                {Math.round((new Date(appointment.end_at) - new Date(appointment.start_at)) / (1000 * 60))} minutos
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-sm text-gray-600">ID de Cita</h3>
              <p className="text-sm font-mono">{appointment.id}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Medical Record Form */}
      <MedicalRecordForm appointmentId={id} />

      {/* Navigation */}
      <div className="flex justify-between">
        <Button 
          variant="outline" 
          onClick={() => window.history.back()}
        >
          ← Volver a la agenda
        </Button>
        <Button 
          onClick={() => setAppointment({...appointment, status: 'completed'})}
          disabled={appointment.status === 'completed'}
        >
          Marcar como completada
        </Button>
      </div>
    </div>
  );
};

export default DoctorAppointmentDetail;