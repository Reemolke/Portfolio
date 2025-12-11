import logo from './logo.svg';
import './App.css';
import SobreMi from './comps/SobreMi';
import Experiencia from './comps/Experiencia';
import Proyectos from './comps/Proyectos';
import { useState } from 'react';
import { useLanguage } from './context/LanguageContext';

function App() {
  const [seccion, setSeccion] = useState("Me");
  const { t } = useLanguage();

  const navClick = (e) => {
    setSeccion(e.target.getAttribute("value"));
    console.log(seccion);
  }
  return (
    <div className="App">
      <header className="App-header">
        <nav className='App-nav'>
          <li value="Experiencia" onClick={navClick}>{t('nav.experience')}</li>
          <li value="Proyectos" onClick={navClick}>{t('nav.projects')}</li>
          <li value="Me" onClick={navClick}>{t('nav.about')}</li>
        </nav>
      </header>
      <div className='App-body'>
        {(seccion == "Me" && <SobreMi />) || (seccion == "Proyectos" && <Proyectos />) || (seccion == "Experiencia" && <Experiencia />)}
      </div>
    </div>
  );
}

export default App;
