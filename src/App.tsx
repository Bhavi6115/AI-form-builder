import { useRouter } from './hooks/useRouter';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { FormBuilder } from './pages/FormBuilder';
import { FormFill } from './pages/FormFill';
import { Analytics } from './pages/Analytics';

function App() {
  const { route, navigate } = useRouter();

  const renderPage = () => {
    switch (route.page) {
      case 'dashboard':
        return <Dashboard navigate={navigate} />;
      case 'builder':
        return <FormBuilder formId={route.formId} navigate={navigate} />;
      case 'fill':
        return <FormFill formId={route.formId} navigate={navigate} />;
      case 'analytics':
        return <Analytics formId={route.formId} navigate={navigate} />;
    }
  };

  return (
    <Layout route={route} navigate={navigate}>
      {renderPage()}
    </Layout>
  );
}

export default App;
