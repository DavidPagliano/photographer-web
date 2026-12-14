import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  Paper,
  Stack,
  Switch,
  Tooltip,
  Typography,
} from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import TodayOutlinedIcon from '@mui/icons-material/TodayOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlineOutlined';
import ArrowForwardOutlinedIcon from '@mui/icons-material/ArrowForwardOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import type { EventProcessStage, IEvent, IProposal } from '../types';

interface CalendarPageProps {
  events: IEvent[];
  proposals: IProposal[];
}

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount || 0);

const toIsoDate = (year: number, month: number, day: number): string => {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
};

const formatLongSpanishDate = (isoDate: string): string => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const formatted = new Intl.DateTimeFormat('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dateObj);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
};

const formatShortDate = (isoDate: string): string => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || 'Por definir';
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
};

const getStageStyles = (stage: EventProcessStage) => {
  switch (stage) {
    case 'Evento Confirmado':
      return { bg: '#BCE0EA', border: '#8AC2D2', chipColor: 'info' as const };
    case 'En Paquetes y Pagos':
      return { bg: '#E6D9CB', border: '#C5B29F', chipColor: 'primary' as const };
    case 'En Etapa de Entrega':
      return { bg: '#F5D6BA', border: '#DFB28B', chipColor: 'warning' as const };
    case 'Finalizado':
      return { bg: '#C8DBC8', border: '#9AB89A', chipColor: 'success' as const };
  }
};

interface CalendarCell {
  isoDate: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

const buildMonthGrid = (year: number, month: number): CalendarCell[] => {
  const firstDayOfMonth = new Date(year, month, 1);
  // Lunes = 0 ... Domingo = 6
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const cells: CalendarCell[] = [];

  // Días del mes anterior
  const prevYear = month === 0 ? year - 1 : year;
  const prevMonth = month === 0 ? 11 : month - 1;
  for (let i = startOffset - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    cells.push({
      isoDate: toIsoDate(prevYear, prevMonth, day),
      dayNumber: day,
      inCurrentMonth: false,
    });
  }

  // Días del mes actual
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      isoDate: toIsoDate(year, month, day),
      dayNumber: day,
      inCurrentMonth: true,
    });
  }

  // Completar hasta múltiplo de 7 (35 o 42 celdas)
  const nextYear = month === 11 ? year + 1 : year;
  const nextMonth = month === 11 ? 0 : month + 1;
  let nextDay = 1;
  while (cells.length % 7 !== 0) {
    cells.push({
      isoDate: toIsoDate(nextYear, nextMonth, nextDay),
      dayNumber: nextDay,
      inCurrentMonth: false,
    });
    nextDay += 1;
  }

  return cells;
};

const CalendarPage = ({ events, proposals }: CalendarPageProps) => {
  const navigate = useNavigate();
  const todayIso = new Date().toISOString().slice(0, 10);

  // Abrir en el mes actual (o si hoy no tiene eventos, igual queda en el mes actual con acceso rápido en la agenda)
  const now = new Date();
  const [viewYear, setViewYear] = useState<number>(now.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(now.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [stageFilter, setStageFilter] = useState<'ALL' | EventProcessStage>('ALL');
  const [showPendingBudgets, setShowPendingBudgets] = useState<boolean>(false);

  const filteredEvents = useMemo(
    () =>
      events.filter(
        (ev) => stageFilter === 'ALL' || ev.stage === stageFilter
      ),
    [events, stageFilter]
  );

  // Presupuestos pendientes (aún no convertidos en evento) con fecha definida
  const pendingDatedProposals = useMemo(() => {
    if (!showPendingBudgets) return [];
    const linkedBudgetIds = new Set(
      events.map((ev) => ev.budgetId).filter(Boolean)
    );
    return proposals.filter(
      (p) =>
        p.eventDate &&
        /^\d{4}-\d{2}-\d{2}$/.test(p.eventDate) &&
        p.status !== 'Rechazado' &&
        !p.linkedEventId &&
        !linkedBudgetIds.has(p.proposalId)
    );
  }, [proposals, events, showPendingBudgets]);

  // Indexar eventos por fecha YYYY-MM-DD
  const eventsByDate = useMemo(() => {
    const map = new Map<string, IEvent[]>();
    filteredEvents.forEach((ev) => {
      if (!ev.eventDate || !/^\d{4}-\d{2}-\d{2}$/.test(ev.eventDate)) return;
      const list = map.get(ev.eventDate) || [];
      list.push(ev);
      map.set(ev.eventDate, list);
    });
    return map;
  }, [filteredEvents]);

  const proposalsByDate = useMemo(() => {
    const map = new Map<string, IProposal[]>();
    pendingDatedProposals.forEach((p) => {
      const list = map.get(p.eventDate) || [];
      list.push(p);
      map.set(p.eventDate, list);
    });
    return map;
  }, [pendingDatedProposals]);

  const monthCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const selectedDayEvents = eventsByDate.get(selectedDate) || [];
  const selectedDayProposals = proposalsByDate.get(selectedDate) || [];

  // Lista ordenada cronológicamente de todos los eventos registrados con fecha
  const sortedRegisteredEvents = useMemo(() => {
    return [...filteredEvents].sort((a, b) => {
      const da = /^\d{4}-\d{2}-\d{2}$/.test(a.eventDate)
        ? a.eventDate
        : '9999-12-31';
      const db = /^\d{4}-\d{2}-\d{2}$/.test(b.eventDate)
        ? b.eventDate
        : '9999-12-31';
      return da.localeCompare(db);
    });
  }, [filteredEvents]);

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const eventsInCurrentMonthCount = useMemo(
    () =>
      filteredEvents.filter((ev) => ev.eventDate?.startsWith(monthPrefix)).length,
    [filteredEvents, monthPrefix]
  );

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleGoToday = () => {
    const t = new Date();
    setViewYear(t.getFullYear());
    setViewMonth(t.getMonth());
    setSelectedDate(todayIso);
  };

  const handleJumpToEvent = (ev: IEvent) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(ev.eventDate)) {
      const [y, m] = ev.eventDate.split('-').map(Number);
      setViewYear(y);
      setViewMonth(m - 1);
      setSelectedDate(ev.eventDate);
    }
  };

  const handleSelectCell = (cell: CalendarCell) => {
    setSelectedDate(cell.isoDate);
    if (!cell.inCurrentMonth) {
      const [y, m] = cell.isoDate.split('-').map(Number);
      setViewYear(y);
      setViewMonth(m - 1);
    }
  };

  return (
    <Box sx={{ pt: { xs: 3, md: 4 }, pb: 8 }}>
      <Container maxWidth={false}>
        {/* Barra de Controles del Calendario */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, md: 2.5 },
            mb: 3,
            bgcolor: 'background.paper',
            border: '1px solid #EAE4DC',
            borderRadius: 2,
          }}
        >
          <Stack spacing={2}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={2}
              sx={{
                justifyContent: 'space-between',
                alignItems: { xs: 'stretch', md: 'center' },
              }}
            >
              {/* Navegación de Mes */}
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Tooltip title="Mes anterior">
                  <IconButton
                    size="small"
                    onClick={handlePrevMonth}
                    sx={{
                      bgcolor: '#FFFFFF',
                      border: '1px solid #EAE4DC',
                      borderRadius: 1.5,
                    }}
                  >
                    <ChevronLeftIcon />
                  </IconButton>
                </Tooltip>

                <Typography
                  variant="h3"
                  sx={{
                    fontSize: { xs: '1.65rem', md: '2rem' },
                    minWidth: { xs: 170, sm: 220 },
                    textAlign: 'center',
                    lineHeight: 1.1,
                  }}
                >
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </Typography>

                <Tooltip title="Mes siguiente">
                  <IconButton
                    size="small"
                    onClick={handleNextMonth}
                    sx={{
                      bgcolor: '#FFFFFF',
                      border: '1px solid #EAE4DC',
                      borderRadius: 1.5,
                    }}
                  >
                    <ChevronRightIcon />
                  </IconButton>
                </Tooltip>

                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<TodayOutlinedIcon fontSize="small" />}
                  onClick={handleGoToday}
                  sx={{ ml: 1, py: 0.7, px: 1.75, whiteSpace: 'nowrap' }}
                >
                  Hoy
                </Button>

                <Chip
                  label={`${eventsInCurrentMonthCount} evento${eventsInCurrentMonthCount === 1 ? '' : 's'} este mes`}
                  size="small"
                  sx={{
                    display: { xs: 'none', sm: 'inline-flex' },
                    bgcolor: '#FFFFFF',
                    border: '1px solid #EAE4DC',
                    fontWeight: 600,
                    ml: 1,
                  }}
                />
              </Stack>

              {/* Toggle presupuestos tentativos */}
              <FormControlLabel
                control={
                  <Switch
                    size="small"
                    checked={showPendingBudgets}
                    onChange={(_, checked) => setShowPendingBudgets(checked)}
                    color="primary"
                  />
                }
                label={
                  <Typography variant="body2" sx={{ fontSize: '0.82rem' }}>
                    Mostrar presupuestos pendientes con fecha
                  </Typography>
                }
                sx={{ m: 0 }}
              />
            </Stack>

            <Divider />

            {/* Filtros por Etapa del Evento */}
            <Stack
              direction="row"
              spacing={1}
              sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center' }}
            >
              {(
                [
                  { key: 'ALL', label: 'Todos los eventos' },
                  { key: 'Evento Confirmado', label: 'Evento Confirmado' },
                  { key: 'En Paquetes y Pagos', label: 'En Paquetes y Pagos' },
                  { key: 'En Etapa de Entrega', label: 'En Etapa de Entrega' },
                  { key: 'Finalizado', label: 'Finalizado' },
                ] as { key: 'ALL' | EventProcessStage; label: string }[]
              ).map((item) => (
                <Chip
                  key={item.key}
                  label={item.label}
                  clickable
                  onClick={() => setStageFilter(item.key)}
                  color={stageFilter === item.key ? 'primary' : 'default'}
                  variant={stageFilter === item.key ? 'filled' : 'outlined'}
                  sx={{ fontWeight: stageFilter === item.key ? 700 : 500 }}
                />
              ))}
            </Stack>
          </Stack>
        </Paper>

        <Grid container spacing={3} sx={{ alignItems: 'flex-start' }}>
          {/* ==================== GRILLA MENSUAL DEL CALENDARIO ==================== */}
          <Grid size={{ xs: 12, lg: 8 }}>
            <Paper
              elevation={0}
              sx={{
                bgcolor: '#FFFFFF',
                border: '1px solid #EAE4DC',
                borderRadius: 2,
                overflow: 'hidden',
              }}
            >
              {/* Encabezado Días de la Semana */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 1fr)',
                  bgcolor: '#FAF7F2',
                  borderBottom: '1px solid #EAE4DC',
                }}
              >
                {WEEKDAYS.map((day) => (
                  <Box
                    key={day}
                    sx={{
                      py: 1.4,
                      textAlign: 'center',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                      color: 'text.secondary',
                    }}
                  >
                    {day}
                  </Box>
                ))}
              </Box>

              {/* Celdas del Mes */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 1fr)',
                }}
              >
                {monthCells.map((cell) => {
                  const dayEvents = eventsByDate.get(cell.isoDate) || [];
                  const dayProposals = proposalsByDate.get(cell.isoDate) || [];
                  const isToday = cell.isoDate === todayIso;
                  const isSelected = cell.isoDate === selectedDate;

                  return (
                    <Box
                      key={cell.isoDate}
                      onClick={() => handleSelectCell(cell)}
                      sx={{
                        minHeight: { xs: 78, sm: 108, md: 118 },
                        p: { xs: 0.75, sm: 1 },
                        borderRight: '1px solid #F2ECE4',
                        borderBottom: '1px solid #F2ECE4',
                        '&:nth-of-type(7n)': { borderRight: 0 },
                        bgcolor: isSelected
                          ? '#FAF7F2'
                          : cell.inCurrentMonth
                            ? '#FFFFFF'
                            : '#FCFAF7',
                        outline: isSelected ? '2px solid #B5A18E' : 'none',
                        outlineOffset: '-2px',
                        cursor: 'pointer',
                        transition: 'background-color 0.15s ease',
                        '&:hover': { bgcolor: '#FAF7F2' },
                        overflow: 'hidden',
                      }}
                    >
                      {/* Número del día */}
                      <Stack
                        direction="row"
                        sx={{
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          mb: 0.5,
                        }}
                      >
                        <Box
                          sx={{
                            width: 26,
                            height: 26,
                            borderRadius: '50%',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.78rem',
                            fontWeight: isToday || isSelected ? 700 : 500,
                            bgcolor: isToday ? 'primary.main' : 'transparent',
                            color: isToday
                              ? 'text.primary'
                              : cell.inCurrentMonth
                                ? 'text.primary'
                                : 'text.disabled',
                          }}
                        >
                          {cell.dayNumber}
                        </Box>

                        {dayEvents.length > 0 && (
                          <Box
                            sx={{
                              width: 7,
                              height: 7,
                              borderRadius: '50%',
                              bgcolor: 'primary.dark',
                              display: { xs: 'block', sm: 'none' },
                            }}
                          />
                        )}
                      </Stack>

                      {/* Pills de eventos registrados */}
                      <Stack spacing={0.4}>
                        {dayEvents.slice(0, 3).map((ev) => {
                          const styles = getStageStyles(ev.stage);
                          return (
                            <Tooltip
                              key={ev.eventId}
                              title={`${ev.title} (${ev.stage})`}
                              arrow
                            >
                              <Box
                                sx={{
                                  px: 0.75,
                                  py: 0.3,
                                  borderRadius: 1,
                                  bgcolor: styles.bg,
                                  borderLeft: `3px solid ${styles.border}`,
                                  fontSize: '0.7rem',
                                  fontWeight: 600,
                                  color: 'text.primary',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  display: { xs: 'none', sm: 'block' },
                                }}
                              >
                                {ev.client.name} · {ev.eventType.split('/')[0].trim()}
                              </Box>
                            </Tooltip>
                          );
                        })}

                        {dayProposals.slice(0, 2).map((prop) => (
                          <Tooltip
                            key={prop.proposalId}
                            title={`Presupuesto pendiente: ${prop.clientName} (${prop.eventType})`}
                            arrow
                          >
                            <Box
                              sx={{
                                px: 0.75,
                                py: 0.25,
                                borderRadius: 1,
                                bgcolor: '#FFFFFF',
                                border: '1px dashed #C5B29F',
                                fontSize: '0.68rem',
                                fontStyle: 'italic',
                                color: 'text.secondary',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                display: { xs: 'none', sm: 'block' },
                              }}
                            >
                              {prop.clientName} (Presupuesto)
                            </Box>
                          </Tooltip>
                        ))}

                        {dayEvents.length > 3 && (
                          <Typography
                            variant="caption"
                            sx={{
                              fontSize: '0.66rem',
                              fontWeight: 700,
                              color: 'text.secondary',
                              pl: 0.5,
                              display: { xs: 'none', sm: 'block' },
                            }}
                          >
                            +{dayEvents.length - 3} más
                          </Typography>
                        )}
                      </Stack>
                    </Box>
                  );
                })}
              </Box>
            </Paper>
          </Grid>

          {/* ==================== PANEL DERECHO: DÍA SELECCIONADO + AGENDA ==================== */}
          <Grid size={{ xs: 12, lg: 4 }}>
            <Stack spacing={3}>
              {/* Detalle del Día Seleccionado */}
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  bgcolor: 'background.paper',
                  border: '1px solid #EAE4DC',
                  borderRadius: 2,
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: 'text.secondary',
                    display: 'block',
                  }}
                >
                  Día seleccionado
                </Typography>
                <Typography
                  variant="h4"
                  sx={{
                    fontSize: '1.05rem',
                    fontWeight: 700,
                    letterSpacing: '0.02em',
                    textTransform: 'none',
                    mt: 0.5,
                    mb: 2,
                  }}
                >
                  {formatLongSpanishDate(selectedDate)}
                </Typography>

                {selectedDayEvents.length === 0 &&
                selectedDayProposals.length === 0 ? (
                  <Box
                    sx={{
                      p: 3,
                      textAlign: 'center',
                      bgcolor: '#FFFFFF',
                      borderRadius: 1.5,
                      border: '1px dashed #D8C8B8',
                    }}
                  >
                    <EventAvailableOutlinedIcon
                      sx={{ fontSize: 32, color: 'text.disabled', mb: 0.75 }}
                    />
                    <Typography variant="body2" color="text.secondary">
                      No hay eventos registrados para esta fecha.
                    </Typography>
                  </Box>
                ) : (
                  <Stack spacing={2}>
                    {selectedDayEvents.map((ev) => {
                      const stageStyle = getStageStyles(ev.stage);
                      return (
                        <Card
                          key={ev.eventId}
                          sx={{
                            bgcolor: '#FFFFFF',
                            border: '1px solid #EAE4DC',
                            borderLeft: `4px solid ${stageStyle.border}`,
                          }}
                        >
                          <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                            <Stack
                              direction="row"
                              sx={{
                                justifyContent: 'space-between',
                                alignItems: 'flex-start',
                                gap: 1,
                                mb: 1,
                              }}
                            >
                              <Typography
                                variant="subtitle2"
                                sx={{ fontWeight: 700, color: 'text.primary' }}
                              >
                                {ev.title}
                              </Typography>
                              <Chip
                                label={ev.stage}
                                color={stageStyle.chipColor}
                                size="small"
                                sx={{ fontWeight: 700, fontSize: '0.7rem' }}
                              />
                            </Stack>

                            <Stack spacing={0.6} sx={{ mb: 1.5 }}>
                              <Stack
                                direction="row"
                                spacing={0.75}
                                sx={{ alignItems: 'center' }}
                              >
                                <PersonOutlineIcon
                                  sx={{ fontSize: 16, color: 'text.secondary' }}
                                />
                                <Typography variant="body2" sx={{ fontSize: '0.82rem' }}>
                                  {ev.client.name} ({ev.client.phone || ev.client.email})
                                </Typography>
                              </Stack>

                              <Stack
                                direction="row"
                                spacing={0.75}
                                sx={{ alignItems: 'center' }}
                              >
                                <PlaceOutlinedIcon
                                  sx={{ fontSize: 16, color: 'text.secondary' }}
                                />
                                <Typography variant="body2" sx={{ fontSize: '0.82rem' }}>
                                  {ev.location || 'Lugar por definir'}
                                </Typography>
                              </Stack>

                              <Stack
                                direction="row"
                                spacing={0.75}
                                sx={{ alignItems: 'center' }}
                              >
                                <PaymentsOutlinedIcon
                                  sx={{ fontSize: 16, color: 'text.secondary' }}
                                />
                                <Typography variant="body2" sx={{ fontSize: '0.82rem' }}>
                                  Abonado:{' '}
                                  <strong>{formatCurrency(ev.totalPaidAmount)}</strong>{' '}
                                  / {formatCurrency(ev.totalPackageAmount)}
                                </Typography>
                              </Stack>

                              <Stack
                                direction="row"
                                spacing={0.75}
                                sx={{ alignItems: 'center' }}
                              >
                                <PhotoCameraOutlinedIcon
                                  sx={{ fontSize: 16, color: 'text.secondary' }}
                                />
                                <Typography variant="body2" sx={{ fontSize: '0.82rem' }}>
                                  Fotos:{' '}
                                  <strong>{ev.delivery.photosDelivered}</strong> /{' '}
                                  {ev.delivery.photosToDeliver}
                                </Typography>
                              </Stack>
                            </Stack>

                            {ev.budgetId && (
                              <Button
                                fullWidth
                                size="small"
                                variant="contained"
                                color="primary"
                                endIcon={<ArrowForwardOutlinedIcon />}
                                onClick={() =>
                                  navigate(`/private/processes/${ev.budgetId}`)
                                }
                              >
                                Abrir Proceso del Evento
                              </Button>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })}

                    {selectedDayProposals.map((prop) => (
                      <Card
                        key={prop.proposalId}
                        sx={{
                          bgcolor: '#FFFFFF',
                          border: '1px dashed #C5B29F',
                        }}
                      >
                        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                          <Stack
                            direction="row"
                            sx={{
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              mb: 0.75,
                            }}
                          >
                            <Typography
                              variant="subtitle2"
                              sx={{ fontWeight: 700 }}
                            >
                              {prop.clientName}
                            </Typography>
                            <Chip
                              label={`Presupuesto · ${prop.status}`}
                              size="small"
                              variant="outlined"
                            />
                          </Stack>
                          <Typography variant="body2" sx={{ fontSize: '0.8rem', mb: 1.25 }}>
                            {prop.eventType} · {prop.location || 'Sin lugar'}
                          </Typography>
                          <Button
                            fullWidth
                            size="small"
                            variant="outlined"
                            endIcon={<ArrowForwardOutlinedIcon />}
                            onClick={() =>
                              navigate(`/private/processes/${prop.proposalId}`)
                            }
                          >
                            Ver Presupuesto
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </Stack>
                )}
              </Paper>

              {/* Agenda General de Eventos Registrados (Acceso Rápido) */}
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  bgcolor: 'background.paper',
                  border: '1px solid #EAE4DC',
                  borderRadius: 2,
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: 'text.secondary',
                    display: 'block',
                    mb: 1.5,
                  }}
                >
                  Todos los eventos registrados ({sortedRegisteredEvents.length})
                </Typography>

                {sortedRegisteredEvents.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    Aún no hay eventos confirmados para mostrar.
                  </Typography>
                ) : (
                  <Stack spacing={1} sx={{ maxHeight: 320, overflowY: 'auto' }}>
                    {sortedRegisteredEvents.map((ev) => {
                      const stageStyle = getStageStyles(ev.stage);
                      const isCurrentSelected = ev.eventDate === selectedDate;
                      return (
                        <Box
                          key={ev.eventId}
                          onClick={() => handleJumpToEvent(ev)}
                          sx={{
                            p: 1.5,
                            borderRadius: 1.5,
                            bgcolor: isCurrentSelected ? '#EFECE6' : '#FFFFFF',
                            border: '1px solid',
                            borderColor: isCurrentSelected
                              ? '#B5A18E'
                              : '#EAE4DC',
                            borderLeft: `4px solid ${stageStyle.border}`,
                            cursor: 'pointer',
                            transition: 'background-color 0.15s ease',
                            '&:hover': { bgcolor: '#FAF7F2' },
                          }}
                        >
                          <Stack
                            direction="row"
                            sx={{
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 1,
                              mb: 0.35,
                            }}
                          >
                            <Typography
                              variant="body2"
                              sx={{
                                fontWeight: 700,
                                color: 'text.primary',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {ev.client.name}
                            </Typography>
                            <Chip
                              label={formatShortDate(ev.eventDate)}
                              size="small"
                              sx={{
                                bgcolor: '#FAF7F2',
                                fontWeight: 700,
                                fontSize: '0.7rem',
                                flexShrink: 0,
                              }}
                            />
                          </Stack>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: 'block' }}
                          >
                            {ev.eventType} · {ev.location || 'Por definir'}
                          </Typography>
                        </Box>
                      );
                    })}
                  </Stack>
                )}
              </Paper>
            </Stack>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default CalendarPage;
