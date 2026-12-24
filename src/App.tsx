import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { LoginScreen } from './modules/auth/LoginScreen';
import { HomeModule } from './modules/home/HomeModule';
import { PlayersModule } from './modules/players/PlayersModule';
import { ConvocatoriasModule } from './modules/convocatorias/ConvocatoriasModule';
import { AttendanceModule } from './modules/attendance/AttendanceModule';
import { DocumentationModule } from './modules/documentation/DocumentationModule';
import { FlagsModule } from './modules/flags/FlagsModule';
import { StatsModule } from './modules/stats/StatsModule';
import { SocialEventsModule } from './modules/social/SocialEventsModule';
import { TeamsModule } from './modules/teams/TeamsModule';
import { FamilyRsvpPage } from './modules/convocatorias/FamilyRsvpPage';
import { FamilySocialRsvpPage } from './modules/social/FamilySocialRsvpPage';
import type { ModuleId } from './types/domain';

const AppShell: React.FC = () => {
  const { session } = useApp();
  const [activeModule, setActiveModule] = useState<ModuleId>('inicio');

  const params = new URLSearchParams(window.location.search);
  const convId = params.get('conv');
  if (convId) {
    return <FamilyRsvpPage convId={convId} />;
  }
  const socialId = params.get('social');
  if (socialId) {
    return <FamilySocialRsvpPage socialId={socialId} />;
  }

  if (!session) {
    return <LoginScreen />;
  }

  return (
    <Layout activeModule={activeModule} onSelectModule={setActiveModule}>
      {activeModule === 'inicio' && <HomeModule onNavigate={setActiveModule} />}
      {activeModule === 'jugadores' && <PlayersModule />}
      {activeModule === 'convocatorias' && <ConvocatoriasModule />}
      {activeModule === 'asistencia' && <AttendanceModule />}
      {activeModule === 'documentacion' && <DocumentationModule />}
      {activeModule === 'banderas' && <FlagsModule />}
      {activeModule === 'estadisticas' && <StatsModule />}
      {activeModule === 'eventos' && <SocialEventsModule />}
      {activeModule === 'equipos' && <TeamsModule />}
    </Layout>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
