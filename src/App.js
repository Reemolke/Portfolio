import logo from './logo.svg';
import './App.css';
import SobreMi from './comps/SobreMi';
import Experiencia from './comps/Experiencia';
import Proyectos from './comps/Proyectos';
import { useState } from 'react';

function App() {
  const [seccion, setSeccion] = useState("Me");

  const navClick = (e) => {
    setSeccion(e.target.getAttribute("value"));
    console.log(seccion);
  }
  return (
    <div className="App">
      <header className="App-header">
        <nav className='App-nav'>
          <li value="Experiencia" onClick={navClick}>Experiencia</li>
          <li value="Proyectos" onClick={navClick}>Proyectos</li>
          <li value="Me" onClick={navClick}>Sobre mí</li>
        </nav>
      </header>
      <div className='App-body'>
        {(seccion == "Me" && <SobreMi />) || (seccion == "Proyectos" && <Proyectos />) || (seccion == "Experiencia" && <Experiencia />)}
      </div>
    </div>
  );
}

export default App;
