import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import {
  BUDGET_RANGES,
  createInitialProposalForm,
  EVENT_TYPES,
  type IEvent,
  type IPackage,
  type IProposal,
  type ProposalFormInput,
} from '../types';
import { evaluatePackageAvailability } from '../services/packageService';

interface ProposalFormProps {
  packages?: IPackage[];
  events?: IEvent[];
  onSubmitProposal: (formData: ProposalFormInput) => IProposal;
}

const ProposalForm = ({
  packages = [],
  events = [],
  onSubmitProposal,
}: ProposalFormProps) => {
  const [formData, setFormData] = useState<ProposalFormInput>(
    createInitialProposalForm
  );
  const [submittedSuccess, setSubmittedSuccess] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');

  const availablePackageOptions = useMemo(() => {
    const refDate =
      formData.eventDate && /^\d{4}-\d{2}-\d{2}$/.test(formData.eventDate)
        ? formData.eventDate
        : new Date().toISOString().slice(0, 10);

    const activeFromStudio = packages
      .filter(
        (pkg) =>
          evaluatePackageAvailability(pkg, events, refDate).isEffectivelyActive
      )
      .map(
        (pkg) =>
          `${pkg.name} ($${new Intl.NumberFormat('es-AR').format(pkg.basePrice)} ARS)`
      );

    if (activeFromStudio.length > 0) {
      return [...activeFromStudio, 'A convenir / Personalizado'];
    }
    return BUDGET_RANGES;
  }, [packages, events, formData.eventDate]);

  const effectiveBudgetValue = availablePackageOptions.includes(
    formData.estimatedBudget
  )
    ? formData.estimatedBudget
    : availablePackageOptions[0] || '';

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError('');

    if (
      !formData.clientName.trim() ||
      !formData.clientEmail.trim() ||
      !formData.message.trim()
    ) {
      setFormError(
        'Por favor completa tu nombre, correo y el detalle de lo que buscas.'
      );
      return;
    }

    onSubmitProposal({
      ...formData,
      estimatedBudget: effectiveBudgetValue,
    });
    setFormData(createInitialProposalForm());
    setSubmittedSuccess(true);
    setTimeout(() => setSubmittedSuccess(false), 6000);
  };

  return (
    <Box id="presupuesto-section" sx={{ py: { xs: 6, md: 9 } }}>
      <Box sx={{ maxWidth: 780, mx: 'auto' }}>
        <Card sx={{ p: { xs: 1, sm: 3 } }}>
          <CardContent>
            <Box sx={{ textAlign: 'center', mb: 3.5 }}>
              <Typography variant="subtitle1" sx={{ mb: 1 }}>
                Propuestas & Consultas
              </Typography>
              <Typography
                variant="h2"
                sx={{ fontSize: { xs: '2.3rem', md: '2.9rem' }, mb: 1 }}
              >
                Pedir Presupuesto
              </Typography>
              <Typography variant="body2" sx={{ maxWidth: 560, mx: 'auto' }}>
                Cuéntame sobre tu evento o sesión ideal. Recibiré tu solicitud y me
                pondré en contacto contigo a la brevedad para enviarte una propuesta
                personalizada.
              </Typography>
            </Box>

            {submittedSuccess && (
              <Alert severity="success" sx={{ mb: 3 }}>
                ¡Gracias! Tu solicitud de presupuesto fue enviada con éxito. Pronto me
                pondré en contacto contigo.
              </Alert>
            )}

            {formError && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {formError}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit} noValidate>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    required
                    label="Tu Nombre Completo"
                    name="clientName"
                    value={formData.clientName}
                    onChange={handleChange}
                    placeholder="Ej: Valentina Morales"
                    size="small"
                    sx={{ bgcolor: '#FFFFFF' }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    required
                    type="email"
                    label="Correo Electrónico"
                    name="clientEmail"
                    value={formData.clientEmail}
                    onChange={handleChange}
                    placeholder="tu@email.com"
                    size="small"
                    sx={{ bgcolor: '#FFFFFF' }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Teléfono / WhatsApp"
                    name="clientPhone"
                    value={formData.clientPhone}
                    onChange={handleChange}
                    placeholder="+54 9 11 ..."
                    size="small"
                    sx={{ bgcolor: '#FFFFFF' }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    type="date"
                    label="Fecha Estimada"
                    name="eventDate"
                    value={formData.eventDate}
                    onChange={handleChange}
                    slotProps={{ inputLabel: { shrink: true } }}
                    size="small"
                    sx={{ bgcolor: '#FFFFFF' }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    select
                    fullWidth
                    label="Tipo de Sesión / Evento"
                    name="eventType"
                    value={formData.eventType}
                    onChange={handleChange}
                    size="small"
                    sx={{ bgcolor: '#FFFFFF' }}
                  >
                    {EVENT_TYPES.map((option) => (
                      <MenuItem key={option} value={option}>
                        {option}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Ciudad / Locación"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="Ej: Palermo, CABA"
                    size="small"
                    sx={{ bgcolor: '#FFFFFF' }}
                  />
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <TextField
                    select
                    fullWidth
                    label="Paquete / Presupuesto Estimado"
                    name="estimatedBudget"
                    value={effectiveBudgetValue}
                    onChange={handleChange}
                    size="small"
                    sx={{ bgcolor: '#FFFFFF' }}
                    helperText={
                      packages.length > 0
                        ? 'Se muestran solo los paquetes habilitados para la fecha seleccionada.'
                        : undefined
                    }
                  >
                    {availablePackageOptions.map((range) => (
                      <MenuItem key={range} value={range}>
                        {range}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    required
                    multiline
                    rows={3}
                    label="Detalles de tu Propuesta o Consulta"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    placeholder="Cuéntame horarios aproximados, cantidad de invitados o ideas que tengas en mente..."
                    sx={{ bgcolor: '#FFFFFF' }}
                  />
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    fullWidth
                    size="large"
                    endIcon={<SendOutlinedIcon />}
                  >
                    Enviar Solicitud de Presupuesto
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
};

export default ProposalForm;
