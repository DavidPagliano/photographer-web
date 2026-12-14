import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import HistoryIcon from '@mui/icons-material/History';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import CloseIcon from '@mui/icons-material/Close';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import PauseCircleOutlineIcon from '@mui/icons-material/PauseCircleOutlineOutlined';
import ScheduleIcon from '@mui/icons-material/Schedule';
import {
  createInitialPackageForm,
  PACKAGE_EVENT_CATEGORIES,
  type IEvent,
  type IPackage,
  type IPackageAvailabilityStatus,
  type PackageFormInput,
  type PackageHistoryAction,
} from '../types';
import { evaluatePackageAvailability } from '../services/packageService';

interface PackagesPageProps {
  packages: IPackage[];
  events: IEvent[];
  onAddPackage: (input: PackageFormInput) => IPackage;
  onEditPackage: (packageId: string, input: PackageFormInput) => void;
  onTogglePackage: (
    packageId: string,
    isEnabled: boolean,
    reason?: string
  ) => void;
  onAddHistoryNote: (packageId: string, note: string) => void;
  onRemovePackage: (packageId: string) => void;
}

type PackageFilterKey = 'ALL' | 'ACTIVE' | 'DISABLED' | 'DATED' | 'AGENDA_PAUSED';

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount || 0);

const formatShortDate = (isoDate?: string): string => {
  if (!isoDate) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    const [y, m, d] = isoDate.split('-');
    return `${d}/${m}/${y}`;
  }
  return isoDate;
};

const formatTimestamp = (iso: string): string => {
  try {
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
};

const getAvailabilityChipColor = (
  state: IPackageAvailabilityStatus['state']
): 'success' | 'default' | 'info' | 'warning' | 'error' => {
  switch (state) {
    case 'active':
      return 'success';
    case 'scheduled':
      return 'info';
    case 'paused_nearby_events':
      return 'warning';
    case 'expired':
      return 'error';
    default:
      return 'default';
  }
};

const getHistoryActionColor = (
  action: PackageHistoryAction
): 'success' | 'info' | 'warning' | 'error' | 'default' => {
  switch (action) {
    case 'Creado':
      return 'info';
    case 'Habilitado':
      return 'success';
    case 'Deshabilitado':
      return 'error';
    case 'Precio actualizado':
    case 'Vigencia actualizada':
      return 'warning';
    default:
      return 'default';
  }
};

const PackagesPage = ({
  packages,
  events,
  onAddPackage,
  onEditPackage,
  onTogglePackage,
  onAddHistoryNote,
  onRemovePackage,
}: PackagesPageProps) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterKey, setFilterKey] = useState<PackageFilterKey>('ALL');
  const [referenceDate, setReferenceDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'info' | 'error';
    message: string;
  } | null>(null);

  // Modal Crear / Editar Paquete
  const [formDialogOpen, setFormDialogOpen] = useState<boolean>(false);
  const [editingPackageId, setEditingPackageId] = useState<string | null>(null);
  const [formData, setFormData] = useState<PackageFormInput>(
    createInitialPackageForm
  );
  const [newItemConcept, setNewItemConcept] = useState<string>('');
  const [newItemPrice, setNewItemPrice] = useState<string>('');

  // Modal Historial del Paquete
  const [historyPackageId, setHistoryPackageId] = useState<string | null>(null);
  const [historyNoteInput, setHistoryNoteInput] = useState<string>('');

  // Modal Confirmar Eliminación
  const [deleteTarget, setDeleteTarget] = useState<IPackage | null>(null);

  const evaluatedPackages = useMemo(
    () =>
      packages.map((pkg) => ({
        pkg,
        availability: evaluatePackageAvailability(pkg, events, referenceDate),
      })),
    [packages, events, referenceDate]
  );

  const filteredPackages = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return evaluatedPackages.filter(({ pkg, availability }) => {
      const matchesFilter =
        filterKey === 'ALL' ||
        (filterKey === 'ACTIVE' && availability.isEffectivelyActive) ||
        (filterKey === 'DISABLED' && !availability.isEffectivelyActive) ||
        (filterKey === 'DATED' &&
          Boolean(pkg.availableFrom || pkg.availableUntil || pkg.relatedEventTag)) ||
        (filterKey === 'AGENDA_PAUSED' &&
          availability.state === 'paused_nearby_events');

      const matchesSearch =
        !query ||
        pkg.name.toLowerCase().includes(query) ||
        pkg.description.toLowerCase().includes(query) ||
        pkg.eventType.toLowerCase().includes(query) ||
        pkg.relatedEventTag.toLowerCase().includes(query) ||
        pkg.items.some((it) => it.concept.toLowerCase().includes(query));

      return matchesFilter && matchesSearch;
    });
  }, [evaluatedPackages, searchTerm, filterKey]);

  const historyPackage = useMemo(
    () => packages.find((p) => p.packageId === historyPackageId) || null,
    [packages, historyPackageId]
  );

  const handleOpenCreate = () => {
    setEditingPackageId(null);
    setFormData(createInitialPackageForm());
    setNewItemConcept('');
    setNewItemPrice('');
    setFormDialogOpen(true);
  };

  const handleOpenEdit = (pkg: IPackage) => {
    setEditingPackageId(pkg.packageId);
    setFormData({
      name: pkg.name,
      description: pkg.description,
      eventType: pkg.eventType,
      basePrice: pkg.basePrice,
      items: pkg.items.map((it) => ({ ...it })),
      isEnabled: pkg.isEnabled,
      availableFrom: pkg.availableFrom,
      availableUntil: pkg.availableUntil,
      relatedEventTag: pkg.relatedEventTag,
      maxNearbyEvents: pkg.maxNearbyEvents,
      nearbyDaysRadius: pkg.nearbyDaysRadius || 7,
      historyNote: '',
    });
    setNewItemConcept('');
    setNewItemPrice('');
    setFormDialogOpen(true);
  };

  const handleAddItemToForm = () => {
    const price = Number(newItemPrice);
    if (!newItemConcept.trim() || Number.isNaN(price) || price < 0) return;

    const nextItems = [
      ...formData.items,
      {
        itemId: `pitem-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        concept: newItemConcept.trim(),
        price,
      },
    ];
    const itemsSum = nextItems.reduce((sum, it) => sum + it.price, 0);

    setFormData((prev) => ({
      ...prev,
      items: nextItems,
      basePrice: itemsSum,
    }));
    setNewItemConcept('');
    setNewItemPrice('');
  };

  const handleRemoveItemFromForm = (itemId: string) => {
    const nextItems = formData.items.filter((it) => it.itemId !== itemId);
    const itemsSum = nextItems.reduce((sum, it) => sum + it.price, 0);
    setFormData((prev) => ({
      ...prev,
      items: nextItems,
      basePrice: nextItems.length > 0 ? itemsSum : prev.basePrice,
    }));
  };

  const handleSubmitForm = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    if (
      formData.availableFrom &&
      formData.availableUntil &&
      formData.availableFrom > formData.availableUntil
    ) {
      setFeedback({
        type: 'error',
        message: 'La fecha "Desde" no puede ser posterior a la fecha "Hasta".',
      });
      return;
    }

    if (editingPackageId) {
      onEditPackage(editingPackageId, formData);
      setFeedback({
        type: 'success',
        message: `Paquete "${formData.name.trim()}" actualizado y registrado en su historial.`,
      });
    } else {
      onAddPackage(formData);
      setFeedback({
        type: 'success',
        message: `Paquete "${formData.name.trim()}" creado correctamente.`,
      });
    }

    setFormDialogOpen(false);
  };

  const handleQuickToggle = (pkg: IPackage, nextEnabled: boolean) => {
    const avail = evaluatePackageAvailability(pkg, events, referenceDate);
    const reason = nextEnabled
      ? `Habilitado desde el panel de paquetes (fecha ref. ${formatShortDate(referenceDate)}).`
      : avail.nearbyEventsCount > 0
        ? `Deshabilitado manualmente (${avail.nearbyEventsCount} evento(s) cercanos a ${formatShortDate(referenceDate)}).`
        : `Deshabilitado manualmente desde el panel de paquetes.`;

    onTogglePackage(pkg.packageId, nextEnabled, reason);
    setFeedback({
      type: 'info',
      message: nextEnabled
        ? `Paquete "${pkg.name}" habilitado.`
        : `Paquete "${pkg.name}" deshabilitado.`,
    });
  };

  const handleAddHistoryNoteSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!historyPackage || !historyNoteInput.trim()) return;
    onAddHistoryNote(historyPackage.packageId, historyNoteInput.trim());
    setHistoryNoteInput('');
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    onRemovePackage(deleteTarget.packageId);
    setFeedback({
      type: 'info',
      message: `Paquete "${deleteTarget.name}" eliminado.`,
    });
    setDeleteTarget(null);
  };

  return (
    <Box sx={{ pt: { xs: 4, md: 5 }, pb: 10 }}>
      <Container maxWidth={false}>
        {/* Barra de Filtros, Fecha de Evaluación, Buscador y Botón Crear (+) */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, md: 2.5 },
            mb: 3.5,
            bgcolor: 'background.paper',
            border: '1px solid #EAE4DC',
            borderRadius: 2,
          }}
        >
          <Stack spacing={2}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1.5}
              sx={{
                justifyContent: 'space-between',
                alignItems: { xs: 'stretch', md: 'center' },
              }}
            >
              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
                {(
                  [
                    { key: 'ALL', label: 'Todos' },
                    { key: 'ACTIVE', label: 'Activos' },
                    { key: 'DISABLED', label: 'No disponibles' },
                    { key: 'DATED', label: 'Con fechas / Temporada' },
                    { key: 'AGENDA_PAUSED', label: 'Pausados por agenda' },
                  ] as { key: PackageFilterKey; label: string }[]
                ).map((item) => (
                  <Chip
                    key={item.key}
                    label={item.label}
                    clickable
                    onClick={() => setFilterKey(item.key)}
                    color={filterKey === item.key ? 'primary' : 'default'}
                    variant={filterKey === item.key ? 'filled' : 'outlined'}
                    sx={{ fontWeight: filterKey === item.key ? 700 : 500 }}
                  />
                ))}
              </Stack>

              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <TextField
                  placeholder="Buscar paquete, evento, temporada o ítem..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  size="small"
                  sx={{ minWidth: { md: 300 }, flexGrow: 1, bgcolor: '#FFFFFF' }}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon fontSize="small" color="action" />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <Tooltip title="Crear nuevo paquete">
                  <IconButton
                    onClick={handleOpenCreate}
                    aria-label="Crear nuevo paquete"
                    sx={{
                      bgcolor: 'primary.main',
                      color: 'text.primary',
                      borderRadius: 1.5,
                      width: 40,
                      height: 40,
                      flexShrink: 0,
                      '&:hover': { bgcolor: 'primary.dark' },
                    }}
                  >
                    <AddIcon />
                  </IconButton>
                </Tooltip>
              </Stack>
            </Stack>

            <Divider />

            {/* Selector de fecha para evaluar disponibilidad según fechas y eventos cercanos */}
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              sx={{
                justifyContent: 'space-between',
                alignItems: { xs: 'flex-start', sm: 'center' },
              }}
            >
              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: 'center', color: 'text.secondary' }}
              >
                <CalendarTodayOutlinedIcon sx={{ fontSize: 18 }} />
                <Typography variant="body2">
                  Evaluando disponibilidad por fecha y eventos cercanos para:
                </Typography>
              </Stack>

              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <TextField
                  type="date"
                  size="small"
                  value={referenceDate}
                  onChange={(e) =>
                    setReferenceDate(
                      e.target.value || new Date().toISOString().slice(0, 10)
                    )
                  }
                  sx={{ bgcolor: '#FFFFFF', width: 175 }}
                />
                {referenceDate !== new Date().toISOString().slice(0, 10) && (
                  <Button
                    size="small"
                    variant="text"
                    onClick={() =>
                      setReferenceDate(new Date().toISOString().slice(0, 10))
                    }
                  >
                    Hoy
                  </Button>
                )}
              </Stack>
            </Stack>
          </Stack>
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

        {/* Grilla de Paquetes */}
        {filteredPackages.length === 0 ? (
          <Paper
            elevation={0}
            sx={{
              p: 6,
              textAlign: 'center',
              bgcolor: 'background.paper',
              border: '1px solid #EAE4DC',
              borderRadius: 2,
            }}
          >
            <Typography variant="h3" sx={{ mb: 1 }}>
              No se encontraron paquetes
            </Typography>
            <Typography variant="body2" sx={{ mb: 3 }}>
              Prueba limpiando el buscador o crea un nuevo paquete con el botón +.
            </Typography>
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ justifyContent: 'center' }}
            >
              <Button
                variant="outlined"
                onClick={() => {
                  setSearchTerm('');
                  setFilterKey('ALL');
                }}
              >
                Ver Todos
              </Button>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handleOpenCreate}
              >
                Crear Paquete
              </Button>
            </Stack>
          </Paper>
        ) : (
          <Grid container spacing={3}>
            {filteredPackages.map(({ pkg, availability }) => (
              <Grid key={pkg.packageId} size={{ xs: 12, md: 6 }}>
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    bgcolor: '#FFFFFF',
                    border: '1px solid',
                    borderColor: availability.isEffectivelyActive
                      ? '#EAE4DC'
                      : '#E5DDD3',
                    opacity: availability.isEffectivelyActive ? 1 : 0.88,
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: '0px 10px 24px rgba(181, 161, 142, 0.16)',
                    },
                  }}
                >
                  <CardContent sx={{ flexGrow: 1, pb: 1.5 }}>
                    {/* Cabecera: Nombre, Categoría y Estado Efectivo */}
                    <Stack
                      direction="row"
                      spacing={1.5}
                      sx={{
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        mb: 1,
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography
                          variant="h4"
                          sx={{
                            fontSize: '1.15rem',
                            fontWeight: 700,
                            color: 'text.primary',
                            lineHeight: 1.25,
                          }}
                        >
                          {pkg.name}
                        </Typography>
                        <Stack
                          direction="row"
                          spacing={0.75}
                          sx={{ flexWrap: 'wrap', gap: 0.75, mt: 1 }}
                        >
                          <Chip
                            label={pkg.eventType}
                            size="small"
                            sx={{ bgcolor: 'primary.light', fontWeight: 600 }}
                          />
                          {pkg.relatedEventTag && (
                            <Chip
                              icon={
                                <LocalOfferOutlinedIcon
                                  sx={{ fontSize: '0.85rem !important' }}
                                />
                              }
                              label={pkg.relatedEventTag}
                              size="small"
                              variant="outlined"
                              sx={{ borderColor: '#D8C8B8' }}
                            />
                          )}
                        </Stack>
                      </Box>

                      <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                        <Chip
                          icon={
                            availability.state === 'active' ? (
                              <CheckCircleOutlineIcon
                                sx={{ fontSize: '0.95rem !important' }}
                              />
                            ) : availability.state === 'scheduled' ? (
                              <ScheduleIcon
                                sx={{ fontSize: '0.95rem !important' }}
                              />
                            ) : (
                              <PauseCircleOutlineIcon
                                sx={{ fontSize: '0.95rem !important' }}
                              />
                            )
                          }
                          label={availability.label}
                          color={getAvailabilityChipColor(availability.state)}
                          size="small"
                          sx={{ fontWeight: 700, mb: 0.75 }}
                        />
                        <Typography
                          variant="h4"
                          sx={{
                            fontSize: '1.3rem',
                            fontWeight: 700,
                            color: 'text.primary',
                          }}
                        >
                          {formatCurrency(pkg.basePrice)}
                        </Typography>
                      </Box>
                    </Stack>

                    {pkg.description && (
                      <Typography
                        variant="body2"
                        sx={{ color: 'text.secondary', mb: 1.5 }}
                      >
                        {pkg.description}
                      </Typography>
                    )}

                    {/* Ítems incluidos en el paquete */}
                    {pkg.items.length > 0 && (
                      <Box sx={{ mb: 2 }}>
                        <Typography
                          variant="caption"
                          sx={{
                            fontWeight: 700,
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            color: 'text.secondary',
                            display: 'block',
                            mb: 0.75,
                          }}
                        >
                          Incluye ({pkg.items.length} conceptos)
                        </Typography>
                        <Stack spacing={0.5}>
                          {pkg.items.map((item) => (
                            <Stack
                              key={item.itemId}
                              direction="row"
                              sx={{
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                fontSize: '0.82rem',
                                color: 'text.primary',
                              }}
                            >
                              <span>· {item.concept}</span>
                              <Typography
                                variant="caption"
                                sx={{ fontWeight: 600, color: 'text.secondary' }}
                              >
                                {formatCurrency(item.price)}
                              </Typography>
                            </Stack>
                          ))}
                        </Stack>
                      </Box>
                    )}

                    {/* Reglas de Fecha y Eventos Cercanos */}
                    <Box
                      sx={{
                        bgcolor: '#FAF7F2',
                        p: 1.5,
                        borderRadius: 1.5,
                        border: '1px solid #EFEAE2',
                      }}
                    >
                      <Stack spacing={0.6}>
                        <Stack
                          direction="row"
                          spacing={0.75}
                          sx={{ alignItems: 'center' }}
                        >
                          <EventAvailableOutlinedIcon
                            sx={{ fontSize: 16, color: 'text.secondary' }}
                          />
                          <Typography
                            variant="caption"
                            sx={{ fontWeight: 600, color: 'text.primary' }}
                          >
                            {availability.reason}
                          </Typography>
                        </Stack>

                        <Stack
                          direction="row"
                          spacing={1.5}
                          sx={{
                            flexWrap: 'wrap',
                            color: 'text.secondary',
                            fontSize: '0.74rem',
                          }}
                        >
                          <span>
                            Vigencia:{' '}
                            <strong>
                              {pkg.availableFrom || pkg.availableUntil
                                ? `${formatShortDate(pkg.availableFrom) || 'Abierta'} → ${formatShortDate(pkg.availableUntil) || 'Abierta'}`
                                : 'Todo el año'}
                            </strong>
                          </span>
                          <span>
                            Eventos cercanos (±{pkg.nearbyDaysRadius || 7}d):{' '}
                            <strong>{availability.nearbyEventsCount}</strong>
                            {pkg.maxNearbyEvents > 0
                              ? ` / máx. ${pkg.maxNearbyEvents}`
                              : ' (sin límite)'}
                          </span>
                        </Stack>
                      </Stack>
                    </Box>
                  </CardContent>

                  <Divider />

                  <CardActions
                    sx={{
                      px: 2,
                      py: 1.25,
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 1,
                    }}
                  >
                    <FormControlLabel
                      control={
                        <Switch
                          size="small"
                          checked={pkg.isEnabled}
                          onChange={(_, checked) =>
                            handleQuickToggle(pkg, checked)
                          }
                          color="primary"
                        />
                      }
                      label={
                        <Typography variant="caption" sx={{ fontWeight: 600 }}>
                          {pkg.isEnabled ? 'Habilitado' : 'Deshabilitado'}
                        </Typography>
                      }
                      sx={{ ml: 0 }}
                    />

                    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                      <Button
                        size="small"
                        variant="outlined"
                        color="inherit"
                        startIcon={<HistoryIcon fontSize="small" />}
                        onClick={() => setHistoryPackageId(pkg.packageId)}
                      >
                        Historial ({pkg.history.length})
                      </Button>

                      <Button
                        size="small"
                        variant="contained"
                        color="primary"
                        startIcon={<EditOutlinedIcon fontSize="small" />}
                        onClick={() => handleOpenEdit(pkg)}
                      >
                        Editar
                      </Button>

                      <Tooltip title="Eliminar paquete">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => setDeleteTarget(pkg)}
                          aria-label="Eliminar paquete"
                          sx={{
                            border: '1px solid #F4E3E0',
                            borderRadius: 1.5,
                            p: 0.75,
                          }}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Container>

      {/* ==================== MODAL CREAR / EDITAR PAQUETE ==================== */}
      <Dialog
        open={formDialogOpen}
        onClose={() => setFormDialogOpen(false)}
        maxWidth="md"
        fullWidth
        slotProps={{
          paper: {
            sx: { bgcolor: 'background.paper', borderRadius: 2 },
          },
        }}
      >
        <DialogTitle
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            pb: 1,
          }}
        >
          <Typography variant="h3" sx={{ fontSize: '1.8rem' }}>
            {editingPackageId ? 'Editar Paquete' : 'Crear Nuevo Paquete'}
          </Typography>
          <IconButton
            size="small"
            onClick={() => setFormDialogOpen(false)}
            aria-label="Cerrar"
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <Box component="form" onSubmit={handleSubmitForm}>
          <DialogContent dividers>
            <Stack spacing={2.5}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 7 }}>
                  <TextField
                    label="Nombre del Paquete *"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Ej: Pack Bodas Primavera / Mini Sesión Navidad"
                    size="small"
                    fullWidth
                    required
                    sx={{ bgcolor: '#FFFFFF' }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 5 }}>
                  <TextField
                    select
                    label="Categoría / Tipo de Evento *"
                    value={formData.eventType}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        eventType: e.target.value,
                      }))
                    }
                    size="small"
                    fullWidth
                    sx={{ bgcolor: '#FFFFFF' }}
                  >
                    {PACKAGE_EVENT_CATEGORIES.map((cat) => (
                      <MenuItem key={cat} value={cat}>
                        {cat}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <TextField
                    label="Descripción del Paquete"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Detalla qué experiencia incluye este paquete..."
                    size="small"
                    multiline
                    rows={2}
                    fullWidth
                    sx={{ bgcolor: '#FFFFFF' }}
                  />
                </Grid>
              </Grid>

              {/* Ítems incluidos y Precio */}
              <Box
                sx={{
                  p: 2,
                  bgcolor: '#FFFFFF',
                  border: '1px solid #EAE4DC',
                  borderRadius: 1.5,
                }}
              >
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1.5}
                  sx={{
                    justifyContent: 'space-between',
                    alignItems: { xs: 'flex-start', sm: 'center' },
                    mb: 1.5,
                  }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Conceptos incluidos en el paquete
                  </Typography>
                  <TextField
                    label="Precio Total del Paquete (ARS)"
                    type="number"
                    size="small"
                    value={formData.basePrice}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        basePrice: Number(e.target.value),
                      }))
                    }
                    sx={{ width: 210 }}
                  />
                </Stack>

                <Stack spacing={1} sx={{ mb: 2 }}>
                  {formData.items.map((item) => (
                    <Stack
                      key={item.itemId}
                      direction="row"
                      spacing={1}
                      sx={{
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        bgcolor: '#FAF7F2',
                        px: 1.5,
                        py: 0.75,
                        borderRadius: 1,
                      }}
                    >
                      <Typography variant="body2">{item.concept}</Typography>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {formatCurrency(item.price)}
                        </Typography>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleRemoveItemFromForm(item.itemId)}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    </Stack>
                  ))}
                </Stack>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                  <TextField
                    label="Agregar concepto (Ej: Álbum 30x30, Pre-boda)"
                    size="small"
                    value={newItemConcept}
                    onChange={(e) => setNewItemConcept(e.target.value)}
                    fullWidth
                  />
                  <TextField
                    label="Precio (ARS)"
                    type="number"
                    size="small"
                    value={newItemPrice}
                    onChange={(e) => setNewItemPrice(e.target.value)}
                    sx={{ width: { sm: 150 } }}
                  />
                  <Button
                    variant="outlined"
                    onClick={handleAddItemToForm}
                    sx={{ whiteSpace: 'nowrap' }}
                  >
                    Sumar
                  </Button>
                </Stack>
              </Box>

              {/* Reglas de Disponibilidad por Fecha y Eventos Cercanos */}
              <Box
                sx={{
                  p: 2,
                  bgcolor: '#FFFFFF',
                  border: '1px solid #EAE4DC',
                  borderRadius: 1.5,
                }}
              >
                <Stack
                  direction="row"
                  sx={{
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 1.5,
                  }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Habilitación por Fecha y Eventos Cercanos
                  </Typography>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={formData.isEnabled}
                        onChange={(_, checked) =>
                          setFormData((prev) => ({ ...prev, isEnabled: checked }))
                        }
                        color="primary"
                      />
                    }
                    label={
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {formData.isEnabled ? 'Habilitado' : 'Deshabilitado'}
                      </Typography>
                    }
                  />
                </Stack>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      label="Disponible Desde"
                      type="date"
                      size="small"
                      fullWidth
                      value={formData.availableFrom}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          availableFrom: e.target.value,
                        }))
                      }
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      label="Disponible Hasta"
                      type="date"
                      size="small"
                      fullWidth
                      value={formData.availableUntil}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          availableUntil: e.target.value,
                        }))
                      }
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      label="Temporada / Evento Cercano"
                      size="small"
                      fullWidth
                      value={formData.relatedEventTag}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          relatedEventTag: e.target.value,
                        }))
                      }
                      placeholder="Ej: Navidad, Día de la Madre"
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Pausar si hay X eventos cercanos (0 = sin límite)"
                      type="number"
                      size="small"
                      fullWidth
                      value={formData.maxNearbyEvents}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          maxNearbyEvents: Math.max(0, Number(e.target.value)),
                        }))
                      }
                      helperText="Deshabilita automáticamente el paquete si la agenda alcanza este límite."
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Radio de cercanía (días)"
                      type="number"
                      size="small"
                      fullWidth
                      value={formData.nearbyDaysRadius}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          nearbyDaysRadius: Math.max(1, Number(e.target.value)),
                        }))
                      }
                      helperText="Cantidad de días (±) alrededor de la fecha para contar eventos."
                    />
                  </Grid>
                </Grid>
              </Box>

              {/* Motivo opcional para el historial */}
              <TextField
                label="Motivo del cambio (opcional · se guarda en el historial del paquete)"
                size="small"
                fullWidth
                value={formData.historyNote || ''}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    historyNote: e.target.value,
                  }))
                }
                placeholder="Ej: Ajuste de precios primavera / Habilitado por campaña de Navidad"
                sx={{ bgcolor: '#FFFFFF' }}
              />
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button
              variant="outlined"
              onClick={() => setFormDialogOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="contained" color="primary">
              {editingPackageId ? 'Guardar Cambios' : 'Crear Paquete'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* ==================== MODAL HISTORIAL PROPIO DEL PAQUETE ==================== */}
      <Dialog
        open={Boolean(historyPackage)}
        onClose={() => setHistoryPackageId(null)}
        maxWidth="sm"
        fullWidth
        slotProps={{
          paper: {
            sx: { bgcolor: 'background.paper', borderRadius: 2 },
          },
        }}
      >
        <DialogTitle
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            pb: 1,
          }}
        >
          <Box>
            <Typography variant="subtitle1" sx={{ fontSize: '0.7rem' }}>
              Historial del Paquete
            </Typography>
            <Typography variant="h4" sx={{ fontSize: '1.35rem', fontWeight: 700 }}>
              {historyPackage?.name}
            </Typography>
          </Box>
          <IconButton
            size="small"
            onClick={() => setHistoryPackageId(null)}
            aria-label="Cerrar historial"
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          {historyPackage && (
            <Stack spacing={2.5}>
              {/* Agregar nota manual al historial */}
              <Box component="form" onSubmit={handleAddHistoryNoteSubmit}>
                <Stack direction="row" spacing={1}>
                  <TextField
                    size="small"
                    fullWidth
                    placeholder="Agregar nota al historial (ej: Promo válida solo con seña)..."
                    value={historyNoteInput}
                    onChange={(e) => setHistoryNoteInput(e.target.value)}
                    sx={{ bgcolor: '#FFFFFF' }}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    sx={{ whiteSpace: 'nowrap' }}
                  >
                    Registrar
                  </Button>
                </Stack>
              </Box>

              <Divider />

              {historyPackage.history.length === 0 ? (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ textAlign: 'center', py: 3 }}
                >
                  Este paquete aún no tiene movimientos registrados.
                </Typography>
              ) : (
                <Stack spacing={1.5}>
                  {historyPackage.history.map((entry) => (
                    <Paper
                      key={entry.historyId}
                      elevation={0}
                      sx={{
                        p: 2,
                        bgcolor: '#FFFFFF',
                        border: '1px solid #EAE4DC',
                        borderRadius: 1.5,
                      }}
                    >
                      <Stack
                        direction="row"
                        sx={{
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          mb: 0.75,
                          gap: 1,
                        }}
                      >
                        <Chip
                          label={entry.action}
                          color={getHistoryActionColor(entry.action)}
                          size="small"
                          sx={{ fontWeight: 700 }}
                        />
                        <Typography variant="caption" color="text.secondary">
                          {formatTimestamp(entry.timestamp)}
                        </Typography>
                      </Stack>

                      <Typography variant="body2" sx={{ color: 'text.primary' }}>
                        {entry.summary}
                      </Typography>

                      {(entry.previousValue || entry.newValue) && (
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ mt: 1, flexWrap: 'wrap', gap: 0.75 }}
                        >
                          {entry.previousValue && (
                            <Chip
                              label={`Antes: ${entry.previousValue}`}
                              size="small"
                              variant="outlined"
                              sx={{ fontSize: '0.72rem' }}
                            />
                          )}
                          {entry.newValue && (
                            <Chip
                              label={`Ahora: ${entry.newValue}`}
                              size="small"
                              sx={{
                                bgcolor: '#FAF7F2',
                                fontSize: '0.72rem',
                                fontWeight: 600,
                              }}
                            />
                          )}
                        </Stack>
                      )}
                    </Paper>
                  ))}
                </Stack>
              )}
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={() => setHistoryPackageId(null)}>Cerrar</Button>
        </DialogActions>
      </Dialog>

      {/* ==================== MODAL CONFIRMAR ELIMINACIÓN ==================== */}
      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Eliminar paquete</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            ¿Estás segura de que deseas eliminar{' '}
            <strong>{deleteTarget?.name}</strong> y todo su historial? Esta acción
            no se puede deshacer.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteTarget(null)}>Cancelar</Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleConfirmDelete}
          >
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PackagesPage;
