import { useLocation } from 'react-router-dom';
import {
  Box,
  Container,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import MailOutlineOutlinedIcon from '@mui/icons-material/MailOutlineOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import firmaImg from '../assets/firma.jpeg';

const Footer = () => {
  const location = useLocation();
  const isPrivateRoute = location.pathname.startsWith('/private');

  if (isPrivateRoute) {
    return (
      <Box
        component="footer"
        sx={{
          bgcolor: 'background.paper',
          borderTop: '1px solid',
          borderColor: 'divider',
          py: 2.5,
          mt: 'auto',
        }}
      >
        <Container maxWidth={false}>
          <Typography
            variant="body2"
            sx={{ fontSize: '0.78rem', textAlign: 'center' }}
          >
            © {new Date().getFullYear()} Daiana Millena Fotografía. Todos los
            derechos reservados.
          </Typography>
        </Container>
      </Box>
    );
  }

  return (
    <Box
      component="footer"
      sx={{
        bgcolor: 'background.paper',
        borderTop: '1px solid',
        borderColor: 'divider',
        pt: 5,
        pb: 3.5,
        mt: 'auto',
      }}
    >
      <Container maxWidth={false}>
        <Stack
          spacing={2.5}
          sx={{
            alignItems: 'center',
            textAlign: 'center',
            maxWidth: 760,
            mx: 'auto',
          }}
        >
          <Box
            component="img"
            src={firmaImg}
            alt="Daiana Millena Fotógrafa"
            sx={{
              maxWidth: 220,
              height: 'auto',
              borderRadius: 1,
              mixBlendMode: 'multiply',
            }}
          />

          <Typography variant="body2" sx={{ maxWidth: 520 }}>
            Capturando momentos irrepetibles con una mirada artística, luz natural
            y estética atemporal para bodas, quinceañeras, retratos y marcas.
          </Typography>

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={{ xs: 1, sm: 3 }}
            divider={
              <Divider
                orientation="vertical"
                flexItem
                sx={{ display: { xs: 'none', sm: 'block' }, my: 0.4 }}
              />
            }
            sx={{
              alignItems: 'center',
              justifyContent: 'center',
              pt: 0.5,
              color: 'text.secondary',
            }}
          >
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <PlaceOutlinedIcon sx={{ fontSize: 17 }} />
              <Typography variant="body2">Buenos Aires, Argentina</Typography>
            </Stack>

            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <MailOutlineOutlinedIcon sx={{ fontSize: 17 }} />
              <Typography variant="body2">contacto@daianamillena.com</Typography>
            </Stack>

            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <EventAvailableOutlinedIcon sx={{ fontSize: 17 }} />
              <Typography variant="body2">Atención con cita previa</Typography>
            </Stack>
          </Stack>
        </Stack>

        <Divider sx={{ my: 3.5 }} />

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          sx={{ justifyContent: 'space-between', alignItems: 'center' }}
        >
          <Typography variant="body2" sx={{ fontSize: '0.78rem' }}>
            © {new Date().getFullYear()} Daiana Millena Fotografía. Todos los
            derechos reservados.
          </Typography>
          <Typography variant="body2" sx={{ fontSize: '0.78rem' }}>
            Estética Fine Art & Documental
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
};

export default Footer;
