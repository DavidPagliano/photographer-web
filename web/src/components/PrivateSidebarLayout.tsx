import { useState } from 'react';
import type { ReactNode } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import DashboardCustomizeOutlinedIcon from '@mui/icons-material/DashboardCustomizeOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import CollectionsOutlinedIcon from '@mui/icons-material/CollectionsOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import logoIcon from '../assets/daiana millena.png';
import Footer from './Footer';

interface SidebarNavItem {
  label: string;
  path: string;
  icon: ReactNode;
  isActive: (pathname: string) => boolean;
}

const SIDEBAR_ITEMS: SidebarNavItem[] = [
  {
    label: 'Dashboard',
    path: '/private/dashboard',
    icon: <DashboardCustomizeOutlinedIcon fontSize="small" />,
    isActive: (p) => p === '/private/dashboard',
  },
  {
    label: 'Presupuestos',
    path: '/private/processes',
    icon: <AccountTreeOutlinedIcon fontSize="small" />,
    isActive: (p) => p.startsWith('/private/processes'),
  },
  {
    label: 'Calendario',
    path: '/private/calendar',
    icon: <CalendarMonthOutlinedIcon fontSize="small" />,
    isActive: (p) => p === '/private/calendar',
  },
  {
    label: 'Clientes',
    path: '/private/clients',
    icon: <PeopleAltOutlinedIcon fontSize="small" />,
    isActive: (p) => p === '/private/clients',
  },
  {
    label: 'Proyectos',
    path: '/private/projects',
    icon: <CollectionsOutlinedIcon fontSize="small" />,
    isActive: (p) => p === '/private/projects',
  },
  {
    label: 'Paquetes',
    path: '/private/packages',
    icon: <LocalOfferOutlinedIcon fontSize="small" />,
    isActive: (p) => p === '/private/packages',
  },
];

const EXPANDED_WIDTH = 250;
const COLLAPSED_WIDTH = 76;

const PrivateSidebarLayout = () => {
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const navigate = useNavigate();
  const location = useLocation();

  const currentWidth = collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH;
  const activeItem = SIDEBAR_ITEMS.find((item) =>
    item.isActive(location.pathname)
  );

  const handleNavigate = (path: string) => {
    setMobileOpen(false);
    navigate(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderSidebarContent = (isCompact: boolean) => (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.paper',
      }}
    >
      {/* Marca & Botón colapsar */}
      <Box
        sx={{
          px: isCompact ? 1 : 2,
          py: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: isCompact ? 'center' : 'space-between',
          gap: 1,
          minHeight: 74,
        }}
      >
        <Box
          onClick={() => handleNavigate('/private/dashboard')}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            cursor: 'pointer',
            userSelect: 'none',
            minWidth: 0,
          }}
        >
          <Box
            component="img"
            src={logoIcon}
            alt="Daiana Millena Logo"
            sx={{
              height: 40,
              width: 'auto',
              objectFit: 'contain',
              flexShrink: 0,
            }}
          />
          {!isCompact && (
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="h3"
                sx={{
                  fontSize: '1.35rem',
                  lineHeight: 1.05,
                  color: 'text.primary',
                  whiteSpace: 'nowrap',
                }}
              >
                Daiana Millena
              </Typography>
              <Stack
                direction="row"
                spacing={0.75}
                sx={{ alignItems: 'center', mt: 0.35 }}
              >
                <Typography
                  variant="subtitle1"
                  sx={{
                    fontSize: '0.56rem',
                    letterSpacing: '0.22em',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Estudio
                </Typography>
                <Chip
                  label="PRIVADO"
                  size="small"
                  sx={{
                    height: 17,
                    fontSize: '0.56rem',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    bgcolor: 'primary.light',
                  }}
                />
              </Stack>
            </Box>
          )}
        </Box>

        {!isCompact && (
          <Tooltip title="Contraer menú">
            <IconButton
              size="small"
              onClick={() => setCollapsed(true)}
              aria-label="Contraer menú lateral"
              sx={{ display: { xs: 'none', md: 'inline-flex' } }}
            >
              <ChevronLeftIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Box>

      {isCompact && (
        <Box
          sx={{
            display: { xs: 'none', md: 'flex' },
            justifyContent: 'center',
            pb: 1,
          }}
        >
          <Tooltip title="Expandir menú" placement="right">
            <IconButton
              size="small"
              onClick={() => setCollapsed(false)}
              aria-label="Expandir menú lateral"
            >
              <ChevronRightIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      )}

      <Divider />

      {/* Lista de Secciones del Panel Privado */}
      <Box sx={{ flexGrow: 1, overflowY: 'auto', py: 1.5, px: 1 }}>
        {!isCompact && (
          <Typography
            variant="caption"
            sx={{
              px: 1.5,
              mb: 1,
              display: 'block',
              fontWeight: 700,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: 'text.secondary',
              fontSize: '0.66rem',
            }}
          >
            Gestión del Estudio
          </Typography>
        )}

        <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {SIDEBAR_ITEMS.map((item) => {
            const active = item.isActive(location.pathname);
            const button = (
              <ListItemButton
                key={item.path}
                selected={active}
                onClick={() => handleNavigate(item.path)}
                sx={{
                  borderRadius: 1.5,
                  minHeight: 44,
                  px: isCompact ? 1.5 : 1.75,
                  justifyContent: isCompact ? 'center' : 'flex-start',
                  borderLeft: active
                    ? '3px solid #B5A18E'
                    : '3px solid transparent',
                  bgcolor: active ? '#EFECE6' : 'transparent',
                  '&.Mui-selected': {
                    bgcolor: '#EFECE6',
                    '&:hover': { bgcolor: '#E8E2D9' },
                  },
                  '&:hover': {
                    bgcolor: '#F4EFE8',
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: isCompact ? 0 : 34,
                    color: active ? 'text.primary' : 'text.secondary',
                    justifyContent: 'center',
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                {!isCompact && (
                  <ListItemText
                    primary={item.label}
                    slotProps={{
                      primary: {
                        sx: {
                          fontSize: '0.84rem',
                          fontWeight: active ? 700 : 500,
                          letterSpacing: '0.06em',
                          textTransform: 'uppercase',
                          color: active ? 'text.primary' : 'text.secondary',
                          whiteSpace: 'nowrap',
                        },
                      },
                    }}
                  />
                )}
              </ListItemButton>
            );

            return isCompact ? (
              <Tooltip key={item.path} title={item.label} placement="right">
                {button}
              </Tooltip>
            ) : (
              button
            );
          })}
        </List>
      </Box>

      <Divider />

      {/* Acción Inferior: Volver a la Web Pública */}
      <Box sx={{ p: isCompact ? 1.25 : 2 }}>
        {isCompact ? (
          <Tooltip title="Volver a Web Pública" placement="right">
            <IconButton
              onClick={() => handleNavigate('/')}
              aria-label="Volver a Web Pública"
              sx={{
                width: '100%',
                borderRadius: 1.5,
                border: '1px solid #D8C8B8',
                color: 'text.primary',
              }}
            >
              <PublicOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        ) : (
          <Button
            fullWidth
            variant="outlined"
            color="primary"
            size="small"
            startIcon={<PublicOutlinedIcon fontSize="small" />}
            onClick={() => handleNavigate('/')}
            sx={{
              py: 1,
              px: 1.5,
              fontSize: '0.72rem',
              letterSpacing: '0.1em',
              whiteSpace: 'nowrap',
            }}
          >
            Volver a Web Pública
          </Button>
        )}
      </Box>
    </Box>
  );

  return (
    <Box
      sx={{
        display: 'flex',
        minHeight: '100svh',
        width: '100%',
        bgcolor: 'background.default',
      }}
    >
      {/* Sidebar Desktop Fijo */}
      <Box
        component="nav"
        aria-label="Menú lateral privado"
        sx={{
          display: { xs: 'none', md: 'block' },
          width: currentWidth,
          flexShrink: 0,
          transition: 'width 0.2s ease',
        }}
      >
        <Drawer
          variant="permanent"
          open
          slotProps={{
            paper: {
              sx: {
                width: currentWidth,
                boxSizing: 'border-box',
                borderRight: '1px solid #EAE4DC',
                bgcolor: 'background.paper',
                transition: 'width 0.2s ease',
                overflowX: 'hidden',
              },
            },
          }}
        >
          {renderSidebarContent(collapsed)}
        </Drawer>
      </Box>

      {/* Sidebar Móvil Desplegable */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        slotProps={{
          paper: {
            sx: {
              width: EXPANDED_WIDTH,
              boxSizing: 'border-box',
              bgcolor: 'background.paper',
            },
          },
        }}
        sx={{ display: { xs: 'block', md: 'none' } }}
      >
        {renderSidebarContent(false)}
      </Drawer>

      {/* Columna Principal: Barra móvil + Contenido + Footer de Copyright */}
      <Box
        sx={{
          flexGrow: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100svh',
        }}
      >
        {/* Barra superior solo visible en pantallas móviles/tablets chicas para abrir el sidebar */}
        <AppBar
          position="sticky"
          elevation={0}
          sx={{ display: { xs: 'block', md: 'none' } }}
        >
          <Toolbar sx={{ minHeight: 60, gap: 1.5, px: 1.5 }}>
            <IconButton
              edge="start"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menú lateral"
            >
              <MenuIcon />
            </IconButton>
            <Typography
              variant="h5"
              sx={{
                fontSize: '0.9rem',
                fontWeight: 700,
                color: 'text.primary',
              }}
            >
              {activeItem?.label || 'Panel Privado'}
            </Typography>
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ flexGrow: 1, width: '100%' }}>
          <Outlet />
        </Box>

        <Footer />
      </Box>
    </Box>
  );
};

export default PrivateSidebarLayout;
