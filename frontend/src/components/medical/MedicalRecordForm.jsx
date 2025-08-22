import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Input } from '../ui/input';
import { Alert, AlertDescription } from '../ui/alert';
import { toast } from '../../hooks/use-toast';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const MedicalRecordForm = ({ appointmentId }) => {
  const [formData, setFormData] = useState({
    chief_complaint: '',
    assessment: '',
    plan: '',
    notes: '',
    attachments: []
  });
  const [loading, setLoading] = useState(false);
  const [prescription, setPrescription] = useState(null);
  const [loadingPrescription, setLoadingPrescription] = useState(false);

  // Load existing medical record
  useEffect(() => {
    const loadMedicalRecord = async () => {
      try {
        const response = await axios.get(`${API}/medical-records/${appointmentId}`);
        if (response.data && response.data.chief_complaint) {
          setFormData({
            chief_complaint: response.data.chief_complaint || '',
            assessment: response.data.assessment || '',
            plan: response.data.plan || '',
            notes: response.data.notes || '',
            attachments: response.data.attachments || []
          });
        }
      } catch (error) {
        console.error('Error loading medical record:', error);
      }
    };

    if (appointmentId) {
      loadMedicalRecord();
    }
  }, [appointmentId]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleFileUpload = async (event) => {
    const files = Array.from(event.target.files);
    // Mock file upload - in real implementation, upload to cloud storage
    const mockUrls = files.map(file => `https://mock-storage.example.com/uploads/${file.name}`);
    setFormData(prev => ({
      ...prev,
      attachments: [...prev.attachments, ...mockUrls]
    }));
    toast({
      title: "Archivos subidos",
      description: `${files.length} archivo(s) agregado(s)`,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API}/medical-records/${appointmentId}`, formData);
      toast({
        title: "Historia clínica guardada",
        description: "Los datos se han guardado correctamente",
      });
    } catch (error) {
      console.error('Error saving medical record:', error);
      toast({
        title: "Error",
        description: "No se pudo guardar la historia clínica",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const generatePrescription = async () => {
    setLoadingPrescription(true);
    try {
      const prescriptionData = {
        appointment_id: appointmentId,
        prescription_data: {
          chief_complaint: formData.chief_complaint,
          assessment: formData.assessment,
          plan: formData.plan
        }
      };

      const response = await axios.post(`${API}/prescriptions/generate`, prescriptionData);
      setPrescription(response.data.prescription);
      toast({
        title: "Receta generada",
        description: "La receta se ha generado exitosamente",
      });
    } catch (error) {
      console.error('Error generating prescription:', error);
      toast({
        title: "Error",
        description: "No se pudo generar la receta",
        variant: "destructive"
      });
    } finally {
      setLoadingPrescription(false);
    }
  };

  const sendPrescription = async (method) => {
    try {
      await axios.post(`${API}/prescriptions/${prescription.id}/send`, { method });
      toast({
        title: "Receta enviada",
        description: `Receta enviada por ${method === 'email' ? 'email' : 'WhatsApp'}`,
      });
    } catch (error) {
      console.error('Error sending prescription:', error);
      toast({
        title: "Error",
        description: "No se pudo enviar la receta",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Historia Clínica</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="chief_complaint">Motivo de consulta</Label>
              <Textarea
                id="chief_complaint"
                value={formData.chief_complaint}
                onChange={(e) => handleInputChange('chief_complaint', e.target.value)}
                placeholder="Describa el motivo principal de la consulta..."
                required
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="assessment">Evaluación/Diagnóstico</Label>
              <Textarea
                id="assessment"
                value={formData.assessment}
                onChange={(e) => handleInputChange('assessment', e.target.value)}
                placeholder="Evaluación médica y diagnóstico..."
                required
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="plan">Plan de tratamiento</Label>
              <Textarea
                id="plan"
                value={formData.plan}
                onChange={(e) => handleInputChange('plan', e.target.value)}
                placeholder="Plan de tratamiento recomendado..."
                required
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="notes">Notas adicionales</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                placeholder="Notas adicionales (opcional)..."
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="attachments">Adjuntos (PDF/Imágenes)</Label>
              <Input
                id="attachments"
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileUpload}
                className="mt-1"
              />
              {formData.attachments.length > 0 && (
                <div className="mt-2">
                  <p className="text-sm text-gray-600">
                    {formData.attachments.length} archivo(s) adjunto(s)
                  </p>
                </div>
              )}
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Guardando...' : 'Guardar Historia Clínica'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Prescription Section */}
      <Card>
        <CardHeader>
          <CardTitle>Receta Digital</CardTitle>
        </CardHeader>
        <CardContent>
          {!prescription ? (
            <Button 
              onClick={generatePrescription} 
              disabled={loadingPrescription || !formData.chief_complaint}
              className="w-full"
            >
              {loadingPrescription ? 'Generando...' : 'Generar Receta'}
            </Button>
          ) : (
            <div className="space-y-4">
              <Alert>
                <AlertDescription>
                  Receta generada exitosamente: {prescription.erx_id}
                </AlertDescription>
              </Alert>
              
              <div className="flex space-x-2">
                <Button 
                  onClick={() => sendPrescription('email')}
                  variant="outline"
                  className="flex-1"
                >
                  Enviar por Email
                </Button>
                <Button 
                  onClick={() => sendPrescription('whatsapp')}
                  variant="outline"
                  className="flex-1"
                >
                  Enviar por WhatsApp
                </Button>
              </div>
              
              <Button 
                onClick={() => window.open(prescription.pdf_url, '_blank')}
                variant="secondary"
                className="w-full"
              >
                Ver PDF de Receta
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MedicalRecordForm;