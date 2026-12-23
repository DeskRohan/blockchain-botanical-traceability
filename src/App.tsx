import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { Header } from './components/Header.js';
import { Sidebar } from './components/Sidebar.js';
import { PwaManager } from './components/PwaManager.js';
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
import { BlockchainExplorerScreen } from './screens/BlockchainExplorerScreen.js';
import { LandingScreen } from './screens/LandingScreen.js';

const MainContent: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [currentScreen, setCurrentScreen] = useState<string>(() => {
    const token = localStorage.getItem('farmsgo_token');
    return token ? 'dashboard' : 'landing';
  });
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [isKycUrl, setIsKycUrl] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Check URL pathname for /kyc, /verify, or /admin route
  useEffect(() => {
    const checkPath = () => {
      const path = window.location.pathname.toLowerCase();
      if (path === '/kyc' || path.startsWith('/kyc')) {
        setIsKycUrl(true);
        setCurrentScreen('kyc-admin');
      } else if (path === '/verify' || path.startsWith('/verify')) {
        setIsKycUrl(false);
        setCurrentScreen('verify');
      } else if (path === '/admin/blockchain-explorer' || path.startsWith('/admin/blockchain-explorer')) {
        setIsKycUrl(false);
        setCurrentScreen('blockchain-explorer');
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
    } else if (screen === 'blockchain-explorer') {
      window.history.pushState({}, '', '/admin/blockchain-explorer');
      setIsKycUrl(false);
      setCurrentScreen('blockchain-explorer');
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

  const handleSelectBatch = (batchId: string) => {
    setSelectedBatchId(batchId);
    setCurrentScreen('batch-details');
  };

  const handleBatchCreated = (batchId: string) => {
    setSelectedBatchId(batchId);
    setCurrentScreen('batch-details');
  };

  // Dedicated Route for /kyc
  if (isKycUrl || currentScreen === 'kyc-admin') {
    const isAuthorizedAdmin =
      isAuthenticated &&
      user &&
      (user.email === 'kyc@farmsgo.in' || user.role === 'KYC Admin');

    if (isAuthorizedAdmin) {
      return (
        <div className="min-h-screen bg-[#FCFAF6] text-[#302D2B] flex font-sans">
          <Sidebar
            currentScreen="kyc-admin"
            onNavigate={handleNavigate}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          />
          <div
            className={`flex-1 min-w-0 flex flex-col transition-[padding] duration-200 ${
              sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[256px]'
            }`}
          >
            <Header currentScreen="kyc-admin" onNavigate={handleNavigate} hasSidebar />
            <main className="flex-grow pb-16 fg-canvas-grid">
              <KycAdminPanel onNavigate={handleNavigate} />
            </main>
            <footer className="bg-white border-t border-botani-border py-4 px-6 text-xs text-[#66635C] safe-bottom">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
                <div>
                  <span className="font-brand font-bold text-sm">FarmsGo</span> • KYC Admin Verification Portal
                </div>
                <div>Authorized Admin Access • kyc@farmsgo.in</div>
              </div>
            </footer>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#FCFAF6] text-[#302D2B] flex flex-col font-sans fg-canvas-grid">
        <Header currentScreen={currentScreen} onNavigate={handleNavigate} />
        <main className="flex-grow pb-16">
          <KycAdminLoginScreen onLoginSuccess={() => setCurrentScreen('kyc-admin')} />
        </main>
        <footer className="bg-white border-t border-botani-border py-5 px-6 text-xs text-[#66635C] safe-bottom">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <div>
              <span className="font-brand font-bold text-sm">FarmsGo</span> • KYC Admin Verification Portal
            </div>
            <div>Authorized Admin Access • kyc@farmsgo.in</div>
          </div>
        </footer>
      </div>
    );
  }

  const isPublicLayout =
    currentScreen === 'landing' ||
    (!isAuthenticated && currentScreen !== 'verify') ||
    currentScreen === 'verify';

  // Authenticated workspace shell (Sidebar + Header)
  if (!isPublicLayout && isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#FCFAF6] text-[#302D2B] flex font-sans">
        <Sidebar
          currentScreen={currentScreen}
          onNavigate={handleNavigate}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        />

        <div
          className={`flex-1 min-w-0 flex flex-col transition-[padding] duration-200 ${
            sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[256px]'
          }`}
        >
          <Header currentScreen={currentScreen} onNavigate={handleNavigate} hasSidebar />

          <main className="flex-grow pb-16 fg-canvas-grid">
            {user?.role === 'System Admin' || user?.email === 'admin@farmsgo.in' ? (
              currentScreen === 'blockchain-explorer' ? (
                <BlockchainExplorerScreen onNavigate={handleNavigate} />
              ) : (
                <SystemAdminDashboard onNavigate={handleNavigate} />
              )
            ) : user?.role === 'KYC Admin' || user?.email === 'kyc@farmsgo.in' ? (
              <KycAdminPanel onNavigate={handleNavigate} />
            ) : (
              <>
                {(currentScreen === 'dashboard' || currentScreen === 'kyc-admin') && (
                  <>
                    {(!user?.role ||
                      user?.role === 'Farmer' ||
                      user?.role === 'Wild Collector') && (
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

                {currentScreen === 'profile' && <ProfileScreen onNavigate={handleNavigate} />}
              </>
            )}
          </main>

          <footer className="bg-white border-t border-botani-border py-4 px-6 lg:px-8 text-xs text-[#66635C] safe-bottom">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
              <div>
                <span className="font-brand font-bold text-sm">FarmsGo</span> • Blockchain-Based Herbal Supply Chain Traceability
              </div>
              <div>Multi-Stakeholder Custody &amp; Ethereum Sepolia Verification</div>
            </div>
          </footer>
        </div>
      </div>
    );
  }

  // Public / unauthenticated layout (Landing, Login, Register, Verify)
  return (
    <div
      className={`min-h-screen bg-[#FCFAF6] text-[#302D2B] flex flex-col font-sans ${
        currentScreen !== 'landing' ? 'fg-canvas-grid' : ''
      }`}
    >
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
        ) : (
          <LandingScreen onNavigate={handleNavigate} />
        )}
      </main>

      <footer className="bg-white border-t border-botani-border py-6 px-4 sm:px-6 md:px-10 text-xs text-[#66635C] safe-bottom">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            <span className="font-brand font-bold text-base">FarmsGo</span> • Blockchain-Based Botanical Traceability
          </div>
          <div>Multi-Stakeholder Custody &amp; Ethereum Sepolia Verification</div>
        </div>
      </footer>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <MainContent />
      <PwaManager />
    </AuthProvider>
  );
};

export default App;
