import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { Header } from './components/Header.js';
import { LoginScreen } from './screens/LoginScreen.js';
import { RegisterScreen } from './screens/RegisterScreen.js';
import { FarmerDashboard } from './screens/FarmerDashboard.js';
import { NewBatchScreen } from './screens/NewBatchScreen.js';
import { BatchDetailsScreen } from './screens/BatchDetailsScreen.js';
import { ProfileScreen } from './screens/ProfileScreen.js';
import { KycAdminPanel } from './screens/KycAdminPanel.js';
import { SystemAdminDashboard } from './screens/SystemAdminDashboard.js';
import { KycAdminLoginScreen } from './screens/KycAdminLoginScreen.js';
import { CollectionCenterDashboard } from './screens/CollectionCenterDashboard.js';
import { LaboratoryDashboard } from './screens/LaboratoryDashboard.js';
import { ManufacturerDashboard } from './screens/ManufacturerDashboard.js';
import { QualityAssuranceDashboard } from './screens/QualityAssuranceDashboard.js';
import { BlockchainVerificationScreen } from './screens/BlockchainVerificationScreen.js';
import { LandingScreen } from './screens/LandingScreen.js';

const MainContent: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [currentScreen, setCurrentScreen] = useState<string>(() => {
    const token = localStorage.getItem('farmsgo_token');
    return token ? 'dashboard' : 'landing';
  });
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [isKycUrl, setIsKycUrl] = useState(false);

  // Check URL pathname for /kyc or /verify route
  useEffect(() => {
    const checkPath = () => {
      const path = window.location.pathname.toLowerCase();
      if (path === '/kyc' || path.startsWith('/kyc')) {
        setIsKycUrl(true);
        setCurrentScreen('kyc-admin');
      } else if (path === '/verify' || path.startsWith('/verify')) {
        setIsKycUrl(false);
        setCurrentScreen('verify');
      } else if (path === '/admin' || path.startsWith('/admin')) {
        setIsKycUrl(false);
        setCurrentScreen('dashboard');
      } else {
        setIsKycUrl(false);
      }
    };

    checkPath();
    window.addEventListener('popstate', checkPath);
    return () => window.removeEventListener('popstate', checkPath);
  }, []);

  const handleNavigate = (screen: string) => {
    if (screen === 'kyc-admin') {
      window.history.pushState({}, '', '/kyc');
      setIsKycUrl(true);
    } else if (screen === 'verify' || screen === 'verify-scan') {
      if (screen === 'verify-scan') {
        window.history.pushState({}, '', '/verify?scan=true');
      } else if (!window.location.pathname.toLowerCase().startsWith('/verify')) {
        window.history.pushState({}, '', '/verify');
      }
      setIsKycUrl(false);
      setCurrentScreen('verify');
      return;
    } else if (screen === 'admin') {
      window.history.pushState({}, '', '/admin');
      setIsKycUrl(false);
      setCurrentScreen('dashboard');
      return;
    } else {
      if (
        window.location.pathname.toLowerCase().startsWith('/kyc') ||
        window.location.pathname.toLowerCase().startsWith('/verify') ||
        window.location.pathname.toLowerCase().startsWith('/admin')
      ) {
        window.history.pushState({}, '', '/');
      }
      setIsKycUrl(false);
    }
    setCurrentScreen(screen);
    if (screen !== 'batch-details') {
      setSelectedBatchId(null);
    }
  };

  const getBackgroundImage = () => {
    if (currentScreen === 'landing' || currentScreen === 'verify' || currentScreen === 'login' || currentScreen === 'register') {
      return '/bg_global.jpg';
    }
    if (user?.role === 'Farmer' || user?.role === 'Wild Collector') return '/bg_farmer.jpg';
    if (user?.role === 'Collection Center') return '/bg_collector.jpg';
    if (user?.role === 'Laboratory') return '/bg_lab.jpg';
    if (user?.role === 'Manufacturer') return '/bg_lab.jpg';
    if (user?.role === 'Quality Assurance Officer') return '/bg_admin.jpg';
    if (user?.role === 'KYC Admin' || user?.role === 'System Admin') return '/bg_admin.jpg';
    return '/bg_global.jpg';
  };

  const handleSelectBatch = (batchId: string) => {
    setSelectedBatchId(batchId);
    setCurrentScreen('batch-details');
  };

  const handleBatchCreated = (batchId: string) => {
    setSelectedBatchId(batchId);
    setCurrentScreen('batch-details');
  };

  // Dedicated Route for /kyc (http://localhost:9600/kyc)
  if (isKycUrl || currentScreen === 'kyc-admin') {
    const isAuthorizedAdmin = isAuthenticated && user && (user.email === 'kyc@farmsgo.in' || user.role === 'KYC Admin');

    return (
      <div className="min-h-screen bg-botani-bg text-botani-text flex flex-col font-sans relative">
        <div 
          className="fixed inset-0 z-0 opacity-50 bg-cover bg-center bg-no-repeat pointer-events-none mix-blend-darken transition-all duration-1000" 
          style={{ backgroundImage: `url('/bg_admin.jpg')` }} 
        />
        <Header currentScreen={currentScreen} onNavigate={handleNavigate} />

        <main className="flex-grow pb-16 relative z-10">
          {isAuthorizedAdmin ? (
            <KycAdminPanel onNavigate={handleNavigate} />
          ) : (
            <KycAdminLoginScreen onLoginSuccess={() => setCurrentScreen('kyc-admin')} />
          )}
        </main>

        <footer className="bg-botani-surface border-t border-botani-border py-6 sm:py-8 px-4 sm:px-6 text-center text-xs text-botani-muted safe-bottom">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4">
            <div><span className="font-serif font-semibold text-botani-text">FarmsGo</span> • KYC Admin Verification Portal</div>
            <div>Authorized Admin Access • kyc@farmsgo.in</div>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-botani-bg text-botani-text flex flex-col font-sans relative">
      {currentScreen !== 'landing' && (
        <div 
          className="fixed inset-0 z-0 opacity-50 bg-cover bg-center bg-no-repeat pointer-events-none mix-blend-darken transition-all duration-1000" 
          style={{ backgroundImage: `url(${getBackgroundImage()})` }} 
        />
      )}
      <Header currentScreen={currentScreen} onNavigate={handleNavigate} />

      <main className="flex-grow pb-16 relative z-10">
        {!isAuthenticated && currentScreen !== 'verify' ? (
          currentScreen === 'landing' ? (
            <LandingScreen onNavigate={handleNavigate} />
          ) : currentScreen === 'register' ? (
            <RegisterScreen onNavigate={handleNavigate} />
          ) : (
            <LoginScreen onNavigate={handleNavigate} />
          )
        ) : currentScreen === 'verify' ? (
          <BlockchainVerificationScreen onNavigate={handleNavigate} />
        ) : user?.role === 'System Admin' || user?.email === 'admin@farmsgo.in' ? (
          <SystemAdminDashboard onNavigate={handleNavigate} />
        ) : user?.role === 'KYC Admin' || user?.email === 'kyc@farmsgo.in' ? (
          <KycAdminPanel onNavigate={handleNavigate} />
        ) : (
          <>
            {currentScreen === 'landing' && (
              <LandingScreen onNavigate={handleNavigate} />
            )}
            {(currentScreen === 'dashboard' || currentScreen === 'kyc-admin') && (
              <>
                {(!user?.role || user?.role === 'Farmer' || user?.role === 'Wild Collector') && (
                  <FarmerDashboard
                    onNavigate={handleNavigate}
                    onSelectBatch={handleSelectBatch}
                  />
                )}
                {user?.role === 'Collection Center' && (
                  <CollectionCenterDashboard
                    onNavigate={handleNavigate}
                    onSelectBatch={handleSelectBatch}
                  />
                )}
                {user?.role === 'Laboratory' && (
                  <LaboratoryDashboard
                    onNavigate={handleNavigate}
                    onSelectBatch={handleSelectBatch}
                  />
                )}
                {user?.role === 'Manufacturer' && (
                  <ManufacturerDashboard
                    onNavigate={handleNavigate}
                    onSelectBatch={handleSelectBatch}
                  />
                )}
                {user?.role === 'Quality Assurance Officer' && (
                  <QualityAssuranceDashboard
                    onNavigate={handleNavigate}
                    onSelectBatch={handleSelectBatch}
                  />
                )}
              </>
            )}

            {currentScreen === 'new-batch' && (
              <NewBatchScreen
                onNavigate={handleNavigate}
                onBatchCreated={handleBatchCreated}
              />
            )}

            {currentScreen === 'batch-details' && selectedBatchId && (
              <BatchDetailsScreen
                batchId={selectedBatchId}
                onNavigate={handleNavigate}
              />
            )}

            {currentScreen === 'profile' && (
              <ProfileScreen onNavigate={handleNavigate} />
            )}
          </>
        )}
      </main>

      {/* Editorial Footer matching design spec */}
      <footer className="bg-botani-surface border-t border-botani-border py-6 sm:py-8 px-4 sm:px-6 md:px-12 text-center text-xs text-botani-muted safe-bottom">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
          <div>
            <span className="font-serif font-semibold text-botani-text text-sm">FarmsGo</span> • Blockchain-Based Botanical Traceability
          </div>
          <div>
            Multi-Stakeholder Custody & Blockchain Verification
          </div>
        </div>
      </footer>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <MainContent />
    </AuthProvider>
  );
};

export default App;
