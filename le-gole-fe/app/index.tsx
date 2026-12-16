import { Redirect } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { Box } from '@/components/ui/box';
import { Spinner } from '@/components/ui/spinner';

// Nessuna pagina di scelta del ruolo: chi apre l'app (o `osterialegole.com`) finisce subito
// nell'Area Cliente, oppure nell'Area Staff se ha già una sessione attiva. Lo staff entra dal
// pulsante "Accedi" della navbar cliente. La rotta `/` resta perché è il punto d'ingresso di
// app nativa, web e link esterni.
export default function IndexRedirect() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <Box className="flex-1 items-center justify-center bg-background">
        <Spinner size="large" />
      </Box>
    );
  }

  return <Redirect href={isAuthenticated ? '/staff' : '/cliente'} />;
}
