import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Stack,
  Step,
  StepButton,
  Stepper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import ArrowBackOutlinedIcon from '@mui/icons-material/ArrowBackOutlined';
import ArrowForwardOutlinedIcon from '@mui/icons-material/ArrowForwardOutlined';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutlineOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import type {
  EventProcessStage,
  IEvent,
  IEventDelivery,
  IPackage,
  IProposal,
  ProposalStatus,
} from '../types';

type DepositMethod = 'Transferencia' | 'Efectivo' | 'Tarjeta' | 'MercadoPago';

const EVENT_TYPES: string[] = [
  'Boda / Casamiento',
  'Quinceañera / 15 Años',
  'Quinceañera (15 Años)',
  'Sesión Pre-Boda / Pareja',
  'Sesión de Retratos / Editorial',
  'Retrato / Book Personal',
  'Maternidad & Familia',
  'Fotografía de Producto / Marca',
  'Evento Corporativo / Producto',
];

const DEFAULT_BUDGET_RANGES: string[] = [
  'Pack Esencial ($150.000 - $280.000 ARS)',
  'Pack Experiencia ($280.000 - $450.000 ARS)',
  'Pack Signature Completo (+$450.000 ARS)',
  'A convenir / Personalizado',
];

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount || 0);

interface BudgetProcessDetailPageProps {
  proposals: IProposal[];
  events: IEvent[];
  packages?: IPackage[];
  onUpdateProposal: (proposalId: string, changes: Partial<IProposal>) => void;
  onRemoveProposal: (proposalId: string) => void;
  onAdvanceToEvent: (
    proposalId: string,
    initialDeposit?: number
  ) => IEvent | null;
  onAddEventItem: (eventId: string, concept: string, price: number) => void;
  onRemoveEventItem: (eventId: string, itemId: string) => void;
  onToggleItemDelivered: (eventId: string, itemId: string) => void;
  onRegisterDeposit: (
    eventId: string,
    depositInput: {
      amount: number;
      method: string;
      targetItemId?: string;
      note: string;
    }
  ) => void;
  onSetEventStage: (eventId: string, stage: EventProcessStage) => void;
  onSaveEventDelivery: (
    eventId: string,
    deliveryChanges: Partial<IEventDelivery>
  ) => void;
}

const BudgetProcessDetailContent = ({
  proposalId,
  proposals,
  events,
  packages = [],
  onUpdateProposal,
  onRemoveProposal,
  onAdvanceToEvent,
  onAddEventItem,
  onRemoveEventItem,
  onToggleItemDelivered,
  onRegisterDeposit,
  onSetEventStage,
  onSaveEventDelivery,
}: BudgetProcessDetailPageProps & { proposalId?: string }) => {
  const navigate = useNavigate();

  const proposal = proposals.find((p) => p.proposalId === proposalId);
  const linkedEvent = events.find(
    (evt) =>
      (proposal && evt.eventId === proposal.linkedEventId) ||
      evt.budgetId === proposalId
  );

  // Paso inicial según el avance real del presupuesto/evento
  const initialStep = !linkedEvent
    ? 0
    : linkedEvent.stage === 'En Etapa de Entrega' ||
        linkedEvent.stage === 'Finalizado'
      ? 2
      : 1;

  const [currentStep, setCurrentStep] = useState<number>(initialStep);

  // Estado local para edición del presupuesto (Paso 1)
  const [clientName, setClientName] = useState<string>(
    proposal?.clientName || ''
  );
  const [clientEmail, setClientEmail] = useState<string>(
    proposal?.clientEmail || ''
  );
  const [clientPhone, setClientPhone] = useState<string>(
    proposal?.clientPhone || ''
  );
  const [eventType, setEventType] = useState<string>(
    proposal?.eventType || EVENT_TYPES[0]
  );
  const [eventDate, setEventDate] = useState<string>(
    proposal?.eventDate || ''
  );
  const [location, setLocation] = useState<string>(proposal?.location || '');
  const [estimatedBudget, setEstimatedBudget] = useState<string>(
    proposal?.estimatedBudget || DEFAULT_BUDGET_RANGES[0]
  );
  const [status, setStatus] = useState<ProposalStatus>(
    proposal?.status || 'Pendiente'
  );
  const [message, setMessage] = useState<string>(proposal?.message || '');

  // Estado para avanzar a evento y gestionar paquetes/depósitos (Paso 2)
  const [initialDepositInput, setInitialDepositInput] = useState<string>('');
  const [newItemConcept, setNewItemConcept] = useState<string>('');
  const [newItemPrice, setNewItemPrice] = useState<string>('');
  const [depositAmount, setDepositAmount] = useState<string>('');
  const [depositMethod, setDepositMethod] =
    useState<DepositMethod>('Transferencia');
  const [depositNote, setDepositNote] = useState<string>('');
  const [depositTargetItem, setDepositTargetItem] = useState<string>('');

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  const eventTypeOptions = useMemo(() => {
    const set = new Set<string>(EVENT_TYPES);
    if (eventType) set.add(eventType);
    return Array.from(set);
  }, [eventType]);

  const packageOptions = useMemo(() => {
    const set = new Set<string>();
    if (estimatedBudget) set.add(estimatedBudget);
    packages.forEach((pkg) => {
      set.add(
        `${pkg.name} ($${new Intl.NumberFormat('es-AR').format(pkg.basePrice)} ARS)`
      );
    });
    DEFAULT_BUDGET_RANGES.forEach((r) => set.add(r));
    return Array.from(set);
  }, [packages, estimatedBudget]);

  if (!proposal) {
    return (
      <Container maxWidth={false} sx={{ py: 8 }}>
        <Paper
          elevation={0}
          sx={{
            p: 5,
            textAlign: 'center',
            bgcolor: 'background.paper',
            border: '1px solid #EAE4DC',
            borderRadius: 2,
          }}
        >
          <Typography variant="h3" sx={{ mb: 1 }}>
            Presupuesto no encontrado
          </Typography>
          <Typography variant="body2" sx={{ mb: 3 }}>
            El presupuesto solicitado no existe o fue eliminado.
          </Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<ArrowBackOutlinedIcon />}
            onClick={() => navigate('/private/processes')}
          >
            Volver a Lista de Presupuestos
          </Button>
        </Paper>
      </Container>
    );
  }

  const persistBudgetChanges = (): boolean => {
    if (!clientName.trim() || !clientEmail.trim()) {
      setFeedback({
        type: 'error',
        message: 'El nombre y el email del cliente son obligatorios.',
      });
      return false;
    }

    onUpdateProposal(proposal.proposalId, {
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim(),
      clientPhone: clientPhone.trim(),
      eventType,
      eventDate,
      location: location.trim(),
      estimatedBudget,
      status,
      message: message.trim(),
    });
    return true;
  };

  const handleSaveBudget = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!persistBudgetChanges()) return;
    setFeedback({
      type: 'success',
      message: 'Datos del presupuesto guardados correctamente.',
    });
  };

  const handleStep1Next = () => {
    if (!persistBudgetChanges()) return;

    if (!linkedEvent) {
      const parsedInitial = Number(initialDepositInput) || 0;
      const createdEvent = onAdvanceToEvent(proposal.proposalId, parsedInitial);
      if (createdEvent) {
        setStatus('Avanzado a Evento');
        setInitialDepositInput('');
        setCurrentStep(1);
        setFeedback({
          type: 'success',
          message:
            '¡Presupuesto confirmado! Ahora estás en el Paso 2 para gestionar el paquete y los pagos.',
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    setFeedback(null);
    setCurrentStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStep2Next = () => {
    if (!linkedEvent) return;
    if (
      linkedEvent.stage === 'Evento Confirmado' ||
      linkedEvent.stage === 'En Paquetes y Pagos'
    ) {
      onSetEventStage(linkedEvent.eventId, 'En Etapa de Entrega');
    }
    setFeedback({
      type: 'info',
      message: 'Avanzaste al Paso 3: Control de entrega de fotos, material y saldo.',
    });
    setCurrentStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinishProcess = () => {
    if (!linkedEvent) return;
    onSetEventStage(linkedEvent.eventId, 'Finalizado');
    setFeedback({
      type: 'success',
      message: '¡Proceso de evento y entrega marcado como Finalizado!',
    });
  };

  const handleDeleteBudget = () => {
    onRemoveProposal(proposal.proposalId);
    navigate('/private/processes');
  };

  const handleAddDynamicItem = () => {
    if (!linkedEvent) return;
    const price = Number(newItemPrice);
    if (!newItemConcept.trim() || !price || price <= 0) {
      setFeedback({
        type: 'error',
        message:
          'Ingresa el concepto y un precio mayor a 0 para el ítem del paquete.',
      });
      return;
    }

    onAddEventItem(linkedEvent.eventId, newItemConcept.trim(), price);
    setNewItemConcept('');
    setNewItemPrice('');
    setFeedback({
      type: 'success',
      message: 'Ítem agregado al paquete del evento.',
    });
  };

  const handleAddDepositSubmit = () => {
    if (!linkedEvent) return;
    const amount = Number(depositAmount);
    if (!amount || amount <= 0) {
      setFeedback({
        type: 'error',
        message: 'Ingresa un monto válido para registrar el pago o depósito.',
      });
      return;
    }

    onRegisterDeposit(linkedEvent.eventId, {
      amount,
      method: depositMethod,
      note: depositNote.trim() || 'Pago parcial de paquete',
      targetItemId: depositTargetItem || undefined,
    });

    setDepositAmount('');
    setDepositNote('');
    setDepositTargetItem('');
    setFeedback({
      type: 'success',
      message: 'Depósito registrado y saldos actualizados.',
    });
  };

  const handleSelectStep = (stepIndex: number) => {
    if (stepIndex > 0 && !linkedEvent) {
      setFeedback({
        type: 'info',
        message:
          'Primero confirma el presupuesto en el Paso 1 para desbloquear el Paso 2 y el Paso 3.',
      });
      return;
    }
    setFeedback(null);
    setCurrentStep(stepIndex);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const paymentPercentage =
    linkedEvent && linkedEvent.totalPackageAmount > 0
      ? Math.min(
          100,
          Math.round(
            (linkedEvent.totalPaidAmount / linkedEvent.totalPackageAmount) * 100
          )
        )
      : 0;

  return (
    <Box sx={{ pt: { xs: 3, md: 4 }, pb: 10 }}>
      <Container maxWidth={false}>
        {/* Cabecera compacta de navegación e identificación */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            mb: 2.5,
          }}
        >
          <Box>
            <Button
              size="small"
              color="inherit"
              startIcon={<ArrowBackOutlinedIcon />}
              onClick={() => navigate('/private/processes')}
              sx={{ px: 0, mb: 0.5 }}
            >
              Volver a Presupuestos
            </Button>
            <Stack
              direction="row"
              spacing={1.25}
              sx={{ alignItems: 'center', flexWrap: 'wrap' }}
            >
              <Typography
                variant="h2"
                sx={{ fontSize: { xs: '1.85rem', md: '2.35rem' }, lineHeight: 1.15 }}
              >
                {proposal.clientName}
              </Typography>
              <Chip
                label={linkedEvent ? linkedEvent.stage : proposal.status}
                size="small"
                color={
                  linkedEvent?.stage === 'Finalizado' ||
                  proposal.status === 'Avanzado a Evento' ||
                  proposal.status === 'Aprobado'
                    ? 'success'
                    : proposal.status === 'En revisión'
                      ? 'info'
                      : 'warning'
                }
                sx={{ fontWeight: 700 }}
              />
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
              {proposal.eventType}
              {proposal.eventDate ? ` · ${proposal.eventDate}` : ''}
              {proposal.location ? ` · ${proposal.location}` : ''}
            </Typography>
          </Box>

          <Button
            size="small"
            variant="outlined"
            color="error"
            startIcon={<DeleteOutlineIcon />}
            onClick={handleDeleteBudget}
          >
            Eliminar
          </Button>
        </Stack>

        {/* Stepper Interactivo de 3 Pasos */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, md: 2.5 },
            mb: 3,
            bgcolor: '#FFFFFF',
            border: '1px solid #EAE4DC',
            borderRadius: 2,
          }}
        >
          <Stepper nonLinear activeStep={currentStep} alternativeLabel>
            <Step completed={Boolean(linkedEvent)}>
              <StepButton onClick={() => handleSelectStep(0)}>
                <Typography
                  variant="body2"
                  sx={{ fontWeight: currentStep === 0 ? 700 : 500 }}
                >
                  Paso 1: Presupuesto
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: { xs: 'none', sm: 'block' } }}
                >
                  Datos del cliente y confirmación
                </Typography>
              </StepButton>
            </Step>

            <Step
              completed={
                linkedEvent?.stage === 'En Etapa de Entrega' ||
                linkedEvent?.stage === 'Finalizado'
              }
              disabled={!linkedEvent}
            >
              <StepButton onClick={() => handleSelectStep(1)}>
                <Typography
                  variant="body2"
                  sx={{ fontWeight: currentStep === 1 ? 700 : 500 }}
                >
                  Paso 2: Paquetes y Pagos
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: { xs: 'none', sm: 'block' } }}
                >
                  {linkedEvent ? 'Ítems dinámicos y depósitos' : 'Confirma Paso 1'}
                </Typography>
              </StepButton>
            </Step>

            <Step
              completed={linkedEvent?.stage === 'Finalizado'}
              disabled={!linkedEvent}
            >
              <StepButton onClick={() => handleSelectStep(2)}>
                <Typography
                  variant="body2"
                  sx={{ fontWeight: currentStep === 2 ? 700 : 500 }}
                >
                  Paso 3: Etapa de Entrega
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: { xs: 'none', sm: 'block' } }}
                >
                  {linkedEvent ? 'Fotos, entregables y cierre' : 'Confirma Paso 1'}
                </Typography>
              </StepButton>
            </Step>
          </Stepper>
        </Paper>

        {feedback && (
          <Alert
            severity={feedback.type}
            sx={{ mb: 3 }}
            onClose={() => setFeedback(null)}
          >
            {feedback.message}
          </Alert>
        )}

        {/* ==================== PANTALLA ÚNICA: PASO 1 (PRESUPUESTO) ==================== */}
        {currentStep === 0 && (
          <Paper
            elevation={0}
            sx={{
              p: { xs: 3, md: 4 },
              bgcolor: 'background.paper',
              border: '1px solid #EAE4DC',
              borderRadius: 2,
            }}
          >
            <Stack
              direction="row"
              sx={{
                justifyContent: 'space-between',
                alignItems: 'center',
                mb: 2.5,
              }}
            >
              <Box>
                <Chip
                  label="PASO 1 DE 3"
                  size="small"
                  sx={{
                    bgcolor: 'primary.light',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    mb: 0.75,
                  }}
                />
                <Typography variant="h3" sx={{ fontSize: '1.85rem' }}>
                  Datos del Presupuesto
                </Typography>
              </Box>
            </Stack>

            <Box component="form" onSubmit={handleSaveBudget}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Nombre del Cliente *"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    size="small"
                    fullWidth
                    required
                    sx={{ bgcolor: '#FFFFFF' }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Email *"
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    size="small"
                    fullWidth
                    required
                    sx={{ bgcolor: '#FFFFFF' }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Teléfono / WhatsApp"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    size="small"
                    fullWidth
                    sx={{ bgcolor: '#FFFFFF' }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    select
                    label="Tipo de Evento"
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    size="small"
                    fullWidth
                    sx={{ bgcolor: '#FFFFFF' }}
                  >
                    {eventTypeOptions.map((type) => (
                      <MenuItem key={type} value={type}>
                        {type}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Fecha del Evento"
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    size="small"
                    fullWidth
                    slotProps={{ inputLabel: { shrink: true } }}
                    sx={{ bgcolor: '#FFFFFF' }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Lugar / Salón del Evento"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Ej: Estancia Villa María, Pilar"
                    size="small"
                    fullWidth
                    sx={{ bgcolor: '#FFFFFF' }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 7 }}>
                  <TextField
                    select
                    label="Paquete / Presupuesto Estimado"
                    value={estimatedBudget}
                    onChange={(e) => setEstimatedBudget(e.target.value)}
                    size="small"
                    fullWidth
                    sx={{ bgcolor: '#FFFFFF' }}
                  >
                    {packageOptions.map((range) => (
                      <MenuItem key={range} value={range}>
                        {range}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid size={{ xs: 12, sm: 5 }}>
                  <FormControl size="small" fullWidth sx={{ bgcolor: '#FFFFFF' }}>
                    <InputLabel>Estado del Presupuesto</InputLabel>
                    <Select
                      label="Estado del Presupuesto"
                      value={status}
                      onChange={(e: SelectChangeEvent) =>
                        setStatus(e.target.value as ProposalStatus)
                      }
                    >
                      <MenuItem value="Pendiente">Pendiente</MenuItem>
                      <MenuItem value="En revisión">En revisión</MenuItem>
                      <MenuItem value="Aprobado">Aprobado</MenuItem>
                      <MenuItem value="Rechazado">Rechazado</MenuItem>
                      <MenuItem value="Avanzado a Evento">
                        Avanzado a Evento
                      </MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <TextField
                    label="Mensaje / Notas del Presupuesto"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    multiline
                    rows={3}
                    size="small"
                    fullWidth
                    sx={{ bgcolor: '#FFFFFF' }}
                  />
                </Grid>
              </Grid>

              {/* Si aún no avanzó a evento, ofrecer seña inicial opcional antes de pasar al Paso 2 */}
              {!linkedEvent && (
                <Box
                  sx={{
                    mt: 3,
                    p: 2.5,
                    bgcolor: '#FFFFFF',
                    border: '1px dashed #D8C8B8',
                    borderRadius: 1.5,
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: 'center', mb: 1 }}
                  >
                    <EventAvailableOutlinedIcon color="primary" fontSize="small" />
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      Confirmación para pasar al Paso 2 (Evento, Paquetes y Pagos)
                    </Typography>
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    Si el cliente ya entregó una seña para reservar la fecha, puedes
                    cargarla aquí antes de avanzar (opcional).
                  </Typography>
                  <TextField
                    label="Seña / Depósito Inicial (Opcional ARS)"
                    type="number"
                    size="small"
                    value={initialDepositInput}
                    onChange={(e) => setInitialDepositInput(e.target.value)}
                    placeholder="Ej: 100000"
                    sx={{ maxWidth: 320 }}
                    fullWidth
                  />
                </Box>
              )}

              <Divider sx={{ my: 3 }} />

              {/* Navegación del Paso 1 */}
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                sx={{ justifyContent: 'space-between', alignItems: 'stretch' }}
              >
                <Button
                  type="submit"
                  variant="outlined"
                  color="primary"
                  startIcon={<SaveOutlinedIcon />}
                >
                  Guardar Cambios
                </Button>

                <Button
                  variant="contained"
                  color="primary"
                  size="large"
                  endIcon={<ArrowForwardOutlinedIcon />}
                  onClick={handleStep1Next}
                >
                  {linkedEvent
                    ? 'Siguiente: Paso 2 (Paquetes y Pagos)'
                    : 'Confirmar Presupuesto y Avanzar al Paso 2'}
                </Button>
              </Stack>
            </Box>
          </Paper>
        )}

        {/* ==================== PANTALLA ÚNICA: PASO 2 (PAQUETES Y PAGOS) ==================== */}
        {currentStep === 1 && linkedEvent && (
          <Paper
            elevation={0}
            sx={{
              p: { xs: 3, md: 4 },
              bgcolor: 'background.paper',
              border: '1px solid #EAE4DC',
              borderRadius: 2,
            }}
          >
            {/* Cabecera del Paso 2 */}
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              sx={{
                justifyContent: 'space-between',
                alignItems: { xs: 'flex-start', sm: 'center' },
                mb: 2.5,
              }}
            >
              <Box>
                <Chip
                  label="PASO 2 DE 3"
                  size="small"
                  sx={{
                    bgcolor: 'primary.light',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    mb: 0.75,
                  }}
                />
                <Typography variant="h3" sx={{ fontSize: '1.85rem' }}>
                  Evento, Paquetes y Pagos
                </Typography>
                <Stack
                  direction="row"
                  spacing={0.75}
                  sx={{ alignItems: 'center', mt: 0.5, color: 'text.secondary' }}
                >
                  <PlaceOutlinedIcon sx={{ fontSize: 16 }} />
                  <Typography variant="body2">
                    {linkedEvent.packageName} · Lugar:{' '}
                    <strong>{linkedEvent.location}</strong>
                  </Typography>
                </Stack>
              </Box>

              <FormControl size="small" sx={{ minWidth: 210, bgcolor: '#FFFFFF' }}>
                <InputLabel>Estado del Evento</InputLabel>
                <Select
                  label="Estado del Evento"
                  value={linkedEvent.stage}
                  onChange={(e: SelectChangeEvent) =>
                    onSetEventStage(
                      linkedEvent.eventId,
                      e.target.value as EventProcessStage
                    )
                  }
                >
                  <MenuItem value="Evento Confirmado">
                    Evento Confirmado
                  </MenuItem>
                  <MenuItem value="En Paquetes y Pagos">
                    En Paquetes y Pagos
                  </MenuItem>
                  <MenuItem value="En Etapa de Entrega">
                    En Etapa de Entrega
                  </MenuItem>
                  <MenuItem value="Finalizado">Finalizado</MenuItem>
                </Select>
              </FormControl>
            </Stack>

            {/* Resumen Financiero */}
            <Box
              sx={{
                bgcolor: '#FFFFFF',
                p: 2,
                borderRadius: 1.5,
                border: '1px solid #EAE4DC',
                mb: 3,
              }}
            >
              <Stack
                direction="row"
                sx={{
                  justifyContent: 'space-between',
                  mb: 1,
                  flexWrap: 'wrap',
                  gap: 1,
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  Total Paquete: {formatCurrency(linkedEvent.totalPackageAmount)}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ color: 'success.main', fontWeight: 700 }}
                >
                  Abonado: {formatCurrency(linkedEvent.totalPaidAmount)} (
                  {paymentPercentage}%)
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color:
                      linkedEvent.pendingBalance === 0
                        ? 'success.main'
                        : 'error.main',
                    fontWeight: 700,
                  }}
                >
                  Saldo Pendiente: {formatCurrency(linkedEvent.pendingBalance)}
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={paymentPercentage}
                sx={{ height: 8, borderRadius: 4, bgcolor: '#EAE4DC' }}
              />
            </Box>

            {/* Bloque 1: Ítems Dinámicos del Paquete */}
            <Typography variant="h4" sx={{ fontSize: '1.2rem', mb: 0.5 }}>
              Ítems Dinámicos del Paquete ({linkedEvent.packageItems.length})
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              Agrega o quita conceptos según lo que elija el cliente y controla cuánto
              se abonó por cada uno.
            </Typography>

            <TableContainer
              sx={{
                bgcolor: '#FFFFFF',
                borderRadius: 1.5,
                border: '1px solid #EAE4DC',
                mb: 2,
              }}
            >
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: '#FAF7F2' }}>
                    <TableCell sx={{ fontWeight: 700 }}>Concepto</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Precio</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Pagado</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Estado</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      Quitar
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {linkedEvent.packageItems.map((item) => {
                    const isFullyPaid = item.paidAmount >= item.price;
                    return (
                      <TableRow key={item.itemId} hover>
                        <TableCell sx={{ fontWeight: 600 }}>
                          {item.concept}
                        </TableCell>
                        <TableCell>{formatCurrency(item.price)}</TableCell>
                        <TableCell>
                          <Chip
                            label={formatCurrency(item.paidAmount)}
                            size="small"
                            color={isFullyPaid ? 'success' : 'warning'}
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={
                              item.delivered
                                ? 'Entregado'
                                : isFullyPaid
                                  ? 'Pagado'
                                  : 'Pendiente'
                            }
                            size="small"
                            color={
                              item.delivered
                                ? 'success'
                                : isFullyPaid
                                  ? 'info'
                                  : 'default'
                            }
                            onClick={() =>
                              onToggleItemDelivered(
                                linkedEvent.eventId,
                                item.itemId
                              )
                            }
                            sx={{ cursor: 'pointer' }}
                          />
                        </TableCell>
                        <TableCell align="right">
                          <Tooltip title="Quitar ítem">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() =>
                                onRemoveEventItem(
                                  linkedEvent.eventId,
                                  item.itemId
                                )
                              }
                            >
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            {/* Agregar Nuevo Ítem */}
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.25}
              sx={{ mb: 3.5 }}
            >
              <TextField
                label="Nuevo concepto (Ej: Álbum extra, Dron, Hora adicional)"
                size="small"
                value={newItemConcept}
                onChange={(e) => setNewItemConcept(e.target.value)}
                fullWidth
                sx={{ bgcolor: '#FFFFFF' }}
              />
              <TextField
                label="Precio (ARS)"
                type="number"
                size="small"
                value={newItemPrice}
                onChange={(e) => setNewItemPrice(e.target.value)}
                sx={{ minWidth: 150, bgcolor: '#FFFFFF' }}
              />
              <Button
                variant="outlined"
                startIcon={<AddCircleOutlineIcon />}
                onClick={handleAddDynamicItem}
                sx={{ whiteSpace: 'nowrap' }}
              >
                Sumar Ítem
              </Button>
            </Stack>

            <Divider sx={{ my: 3 }} />

            {/* Bloque 2: Depósitos / Señas */}
            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: 'center', mb: 1.5 }}
            >
              <PaymentsOutlinedIcon color="primary" fontSize="small" />
              <Typography variant="h4" sx={{ fontSize: '1.2rem' }}>
                Registrar Depósito / Pago
              </Typography>
            </Stack>

            <Grid container spacing={1.5} sx={{ mb: 2 }}>
              <Grid size={{ xs: 12, sm: 3 }}>
                <TextField
                  label="Monto (ARS)"
                  type="number"
                  size="small"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  fullWidth
                  sx={{ bgcolor: '#FFFFFF' }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 3 }}>
                <FormControl size="small" fullWidth sx={{ bgcolor: '#FFFFFF' }}>
                  <InputLabel>Método</InputLabel>
                  <Select
                    label="Método"
                    value={depositMethod}
                    onChange={(e: SelectChangeEvent) =>
                      setDepositMethod(e.target.value as DepositMethod)
                    }
                  >
                    <MenuItem value="Transferencia">Transferencia</MenuItem>
                    <MenuItem value="Efectivo">Efectivo</MenuItem>
                    <MenuItem value="Tarjeta">Tarjeta</MenuItem>
                    <MenuItem value="MercadoPago">MercadoPago</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl size="small" fullWidth sx={{ bgcolor: '#FFFFFF' }}>
                  <InputLabel>Aplicar a ítem del paquete</InputLabel>
                  <Select
                    label="Aplicar a ítem del paquete"
                    value={depositTargetItem}
                    onChange={(e: SelectChangeEvent) =>
                      setDepositTargetItem(e.target.value)
                    }
                  >
                    <MenuItem value="">
                      Distribución automática en el paquete
                    </MenuItem>
                    {linkedEvent.packageItems.map((it) => (
                      <MenuItem key={it.itemId} value={it.itemId}>
                        {it.concept} (Falta:{' '}
                        {formatCurrency(Math.max(0, it.price - it.paidAmount))})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 8 }}>
                <TextField
                  label="Nota del pago (Ej: Seña 50%, Cuota álbum)"
                  size="small"
                  value={depositNote}
                  onChange={(e) => setDepositNote(e.target.value)}
                  fullWidth
                  sx={{ bgcolor: '#FFFFFF' }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Button
                  variant="contained"
                  color="primary"
                  fullWidth
                  onClick={handleAddDepositSubmit}
                  sx={{ height: 40 }}
                >
                  Registrar Depósito
                </Button>
              </Grid>
            </Grid>

            {linkedEvent.deposits.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography
                  variant="caption"
                  sx={{ fontWeight: 700, display: 'block', mb: 1 }}
                >
                  Historial de Pagos ({linkedEvent.deposits.length}):
                </Typography>
                <Stack spacing={0.75} sx={{ maxHeight: 160, overflowY: 'auto' }}>
                  {linkedEvent.deposits.map((dep) => (
                    <Stack
                      key={dep.depositId}
                      direction="row"
                      sx={{
                        justifyContent: 'space-between',
                        fontSize: '0.82rem',
                        bgcolor: '#FFFFFF',
                        p: 1.1,
                        borderRadius: 1,
                        border: '1px solid #EAE4DC',
                      }}
                    >
                      <span>
                        <strong>{formatCurrency(dep.amount)}</strong> ·{' '}
                        {dep.method} — {dep.note}
                      </span>
                      <Typography variant="caption" color="text.secondary">
                        {dep.date}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Box>
            )}

            <Divider sx={{ my: 3 }} />

            {/* Navegación del Paso 2 */}
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              sx={{ justifyContent: 'space-between', alignItems: 'stretch' }}
            >
              <Button
                variant="outlined"
                color="inherit"
                startIcon={<ArrowBackOutlinedIcon />}
                onClick={() => handleSelectStep(0)}
              >
                Anterior: Paso 1 (Presupuesto)
              </Button>

              <Button
                variant="contained"
                color="primary"
                size="large"
                endIcon={<ArrowForwardOutlinedIcon />}
                onClick={handleStep2Next}
              >
                Siguiente: Paso 3 (Etapa de Entrega)
              </Button>
            </Stack>
          </Paper>
        )}

        {/* ==================== PANTALLA ÚNICA: PASO 3 (ETAPA DE ENTREGA) ==================== */}
        {currentStep === 2 && linkedEvent && (
          <Paper
            elevation={0}
            sx={{
              p: { xs: 3, md: 4 },
              bgcolor: 'background.paper',
              border: '1px solid #EAE4DC',
              borderRadius: 2,
            }}
          >
            {/* Cabecera del Paso 3 */}
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              sx={{
                justifyContent: 'space-between',
                alignItems: { xs: 'flex-start', sm: 'center' },
                mb: 2.5,
              }}
            >
              <Box>
                <Chip
                  label="PASO 3 DE 3"
                  size="small"
                  sx={{
                    bgcolor: 'primary.light',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    mb: 0.75,
                  }}
                />
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <LocalShippingOutlinedIcon color="primary" />
                  <Typography variant="h3" sx={{ fontSize: '1.85rem' }}>
                    Etapa de Entrega
                  </Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  Controla las fotografías entregadas, el material físico, el link de
                  descarga y el cierre final del saldo.
                </Typography>
              </Box>

              {linkedEvent.stage === 'Finalizado' && (
                <Chip
                  icon={<CheckCircleOutlineIcon />}
                  label="Proceso Finalizado"
                  color="success"
                  sx={{ fontWeight: 700 }}
                />
              )}
            </Stack>

            {/* Resumen de Cierre (Saldo + Fotos) */}
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Box
                  sx={{
                    p: 2,
                    bgcolor: '#FFFFFF',
                    borderRadius: 1.5,
                    border: '1px solid #EAE4DC',
                  }}
                >
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ fontWeight: 700, display: 'block', mb: 0.5 }}
                  >
                    ESTADO DEL DINERO
                  </Typography>
                  <Stack
                    direction="row"
                    sx={{ justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <Typography variant="h4" sx={{ fontSize: '1.25rem' }}>
                      {linkedEvent.delivery.isMoneySettled
                        ? 'Saldado 100%'
                        : `Resta ${formatCurrency(linkedEvent.pendingBalance)}`}
                    </Typography>
                    <Chip
                      icon={<CheckCircleOutlineIcon />}
                      label={
                        linkedEvent.delivery.isMoneySettled
                          ? 'Saldado'
                          : 'Pendiente'
                      }
                      color={
                        linkedEvent.delivery.isMoneySettled
                          ? 'success'
                          : 'warning'
                      }
                      size="small"
                    />
                  </Stack>
                </Box>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <Box
                  sx={{
                    p: 2,
                    bgcolor: '#FFFFFF',
                    borderRadius: 1.5,
                    border: '1px solid #EAE4DC',
                  }}
                >
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ fontWeight: 700, display: 'block', mb: 0.5 }}
                  >
                    FOTOGRAFÍAS ENTREGADAS
                  </Typography>
                  <Stack
                    direction="row"
                    sx={{ justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <Typography variant="h4" sx={{ fontSize: '1.25rem' }}>
                      {linkedEvent.delivery.photosDelivered} /{' '}
                      {linkedEvent.delivery.photosToDeliver}
                    </Typography>
                    <Chip
                      icon={<CheckCircleOutlineIcon />}
                      label={
                        linkedEvent.delivery.isPhotosDelivered
                          ? 'Entregadas ✓'
                          : 'Marcar Entregadas'
                      }
                      color={
                        linkedEvent.delivery.isPhotosDelivered
                          ? 'success'
                          : 'default'
                      }
                      onClick={() =>
                        onSaveEventDelivery(linkedEvent.eventId, {
                          isPhotosDelivered:
                            !linkedEvent.delivery.isPhotosDelivered,
                          photosDelivered: !linkedEvent.delivery
                            .isPhotosDelivered
                            ? linkedEvent.delivery.photosToDeliver
                            : linkedEvent.delivery.photosDelivered,
                        })
                      }
                      sx={{ cursor: 'pointer', fontWeight: 600 }}
                      size="small"
                    />
                  </Stack>
                </Box>
              </Grid>
            </Grid>

            {/* Controles de Entrega */}
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Fotos Entregadas"
                  type="number"
                  size="small"
                  value={linkedEvent.delivery.photosDelivered}
                  onChange={(e) =>
                    onSaveEventDelivery(linkedEvent.eventId, {
                      photosDelivered: Number(e.target.value),
                    })
                  }
                  fullWidth
                  sx={{ bgcolor: '#FFFFFF' }}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Total de Fotos a Entregar"
                  type="number"
                  size="small"
                  value={linkedEvent.delivery.photosToDeliver}
                  onChange={(e) =>
                    onSaveEventDelivery(linkedEvent.eventId, {
                      photosToDeliver: Number(e.target.value),
                    })
                  }
                  fullWidth
                  sx={{ bgcolor: '#FFFFFF' }}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  label="Entregables Físicos (Álbum, Fotolibro, Pendrive, Caja)"
                  size="small"
                  value={linkedEvent.delivery.physicalDeliverables}
                  onChange={(e) =>
                    onSaveEventDelivery(linkedEvent.eventId, {
                      physicalDeliverables: e.target.value,
                    })
                  }
                  fullWidth
                  sx={{ bgcolor: '#FFFFFF' }}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  label="Link de Galería / Descarga Online"
                  size="small"
                  value={linkedEvent.delivery.deliveryLink}
                  onChange={(e) =>
                    onSaveEventDelivery(linkedEvent.eventId, {
                      deliveryLink: e.target.value,
                    })
                  }
                  placeholder="https://drive.google.com/..."
                  fullWidth
                  sx={{ bgcolor: '#FFFFFF' }}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  label="Notas de Entrega"
                  size="small"
                  multiline
                  rows={3}
                  value={linkedEvent.delivery.deliveryNotes || ''}
                  onChange={(e) =>
                    onSaveEventDelivery(linkedEvent.eventId, {
                      deliveryNotes: e.target.value,
                    })
                  }
                  placeholder="Comentarios sobre el retiro del álbum, confirmación del cliente, etc."
                  fullWidth
                  sx={{ bgcolor: '#FFFFFF' }}
                />
              </Grid>
            </Grid>

            <Divider sx={{ my: 3 }} />

            {/* Navegación del Paso 3 */}
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              sx={{ justifyContent: 'space-between', alignItems: 'stretch' }}
            >
              <Button
                variant="outlined"
                color="inherit"
                startIcon={<ArrowBackOutlinedIcon />}
                onClick={() => handleSelectStep(1)}
              >
                Anterior: Paso 2 (Paquetes y Pagos)
              </Button>

              {linkedEvent.stage === 'Finalizado' ? (
                <Button
                  variant="contained"
                  color="success"
                  startIcon={<CheckCircleOutlineIcon />}
                  onClick={() => navigate('/private/processes')}
                >
                  Finalizado · Volver a Presupuestos
                </Button>
              ) : (
                <Button
                  variant="contained"
                  color="primary"
                  size="large"
                  startIcon={<CheckCircleOutlineIcon />}
                  onClick={handleFinishProcess}
                >
                  Finalizar Proceso y Entrega
                </Button>
              )}
            </Stack>
          </Paper>
        )}

        {/* Fallback seguro si intenta ver paso 2 o 3 sin evento confirmado */}
        {currentStep > 0 && !linkedEvent && (
          <Paper
            elevation={0}
            sx={{
              p: 5,
              textAlign: 'center',
              bgcolor: 'background.paper',
              border: '1px dashed #D8C8B8',
              borderRadius: 2,
            }}
          >
            <LockOutlinedIcon
              sx={{ fontSize: 40, color: 'text.secondary', mb: 1 }}
            />
            <Typography variant="h3" sx={{ mb: 1 }}>
              Paso bloqueado
            </Typography>
            <Typography variant="body2" sx={{ mb: 2.5 }}>
              Debes confirmar el presupuesto en el Paso 1 para avanzar a esta etapa.
            </Typography>
            <Button
              variant="contained"
              onClick={() => setCurrentStep(0)}
              startIcon={<ArrowBackOutlinedIcon />}
            >
              Ir al Paso 1
            </Button>
          </Paper>
        )}
      </Container>
    </Box>
  );
};

const BudgetProcessDetailPage = (props: BudgetProcessDetailPageProps) => {
  const { proposalId } = useParams<{ proposalId: string }>();
  return (
    <BudgetProcessDetailContent
      key={proposalId || 'unknown'}
      proposalId={proposalId}
      {...props}
    />
  );
};

export default BudgetProcessDetailPage;
