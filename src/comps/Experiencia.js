import React from 'react';

function Experiencia() {
    const experiences = [
        {
            role: "Data Engineer",
            company: "Integra Tecnología",
            period: "sept. 2024 - jun. 2025",
            location: "Calatayud, Aragón, España",
            type: "Contrato de formación",
            description: "Desarrollo de software y soluciones tecnológicas en entorno empresarial. Enfoque en tecnologías Microsoft y Python.",
            skills: ["Git", "Desarrollo de SaaS", "Trabajo en equipo", "Python", "Microsoft Azure", "Microsoft Fabric", "SQL", "ETL"]
        },
        {
            role: "Data Engineer",
            company: "Integra Tecnología",
            period: "abr. 2024 - jun. 2024",
            location: "Calatayud, Aragón, España",
            type: "Contrato de prácticas",
            description: "Prácticas curriculares enfocadas en el desarrollo de soluciones SaaS y control de versiones.",
            skills: ["Git", "Desarrollo de SaaS", "Trabajo en equipo", "Python", "Microsoft Azure", "Microsoft Fabric", "SQL", "ETL"]
        }
    ];

    const education = [
        {
            degree: "Desarrollo de aplicaciones multiplataforma",
            school: "IES Emilio Jimeno",
            period: "sept. 2022 - jun. 2024",
            level: "Ciclo Formativo de Grado Superior",
            skills: ["JPA", "Java", "SQL", "Programación Orientada a Objetos", "Hibernate", "Spring Boot", "Postgres", "Firebase", "Android Studio", "Kotlin"]
        },
        {
            degree: "Desarrollo de aplicaciones Web",
            school: "IES Emilio Jimeno",
            period: "sept. 2022 - jun. 2024",
            level: "Ciclo Formativo de Grado Superior",
            skills: ["Javascript", "HTML5", "CSS3", "MySql", "PHP", "Laravel", "React"]
        }
    ];

    return (
        <div style={{
            width: '100%',
            maxWidth: '900px',
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '40px'
        }}>

            {/* Experience Section */}
            <section>
                <h2 style={{ textAlign: 'center', marginBottom: '20px', fontSize: '2rem' }}>Experiencia Profesional</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {experiences.map((exp, index) => (
                        <div key={index} className="glass-panel" style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                            position: 'relative',
                            borderLeft: '4px solid var(--primary)',
                            paddingLeft: '25px'
                        }}>
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'baseline',
                                flexWrap: 'wrap'
                            }}>
                                <h3 style={{ fontSize: '1.4rem', color: 'white', margin: 0 }}>{exp.role}</h3>
                                <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>{exp.period}</span>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                                <h4 style={{ fontSize: '1.1rem', color: 'var(--text-muted)', margin: 0 }}>{exp.company}</h4>
                                <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontStyle: 'italic' }}>{exp.type} • {exp.location}</span>
                            </div>

                            <p style={{ lineHeight: '1.6', color: '#e2e8f0', marginTop: '5px' }}>
                                {exp.description}
                            </p>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '5px' }}>
                                {exp.skills.map(s => (
                                    <span key={s} style={{
                                        fontSize: '0.8rem',
                                        padding: '4px 10px',
                                        borderRadius: '12px',
                                        background: 'rgba(59, 130, 246, 0.15)',
                                        color: '#93c5fd',
                                        border: '1px solid rgba(59, 130, 246, 0.3)'
                                    }}>
                                        {s}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Education Section */}
            <section>
                <h2 style={{ textAlign: 'center', marginBottom: '20px', fontSize: '2rem' }}>Educación</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {education.map((edu, index) => (
                        <div key={index} className="glass-panel" style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                            position: 'relative',
                            borderLeft: '4px solid var(--secondary)',
                            paddingLeft: '25px'
                        }}>
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'baseline',
                                flexWrap: 'wrap'
                            }}>
                                <h3 style={{ fontSize: '1.4rem', color: 'white', margin: 0 }}>{edu.degree}</h3>
                                <span style={{ color: 'var(--secondary)', fontWeight: 'bold' }}>{edu.period}</span>
                            </div>

                            <h4 style={{ fontSize: '1.1rem', color: 'var(--text-muted)', margin: 0 }}>{edu.school}</h4>
                            <span style={{ fontSize: '0.9rem', color: '#94a3b8' }}>{edu.level}</span>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '5px' }}>
                                {edu.skills.map(s => (
                                    <span key={s} style={{
                                        fontSize: '0.8rem',
                                        padding: '4px 10px',
                                        borderRadius: '12px',
                                        background: 'rgba(34, 197, 94, 0.15)',
                                        color: '#86efac',
                                        border: '1px solid rgba(34, 197, 94, 0.3)'
                                    }}>
                                        {s}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

        </div>
    );
}

export default Experiencia;
