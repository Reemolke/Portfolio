import React from 'react';
import { useLanguage } from '../context/LanguageContext';

function Experiencia() {
    const { t } = useLanguage();

    const experiences = [
        {
            role: t('experience.roles.dataEngineer'),
            company: "Integra Tecnología",
            period: "sept. 2024 - jun. 2025",
            location: "Calatayud, Aragón, España",
            type: t('experience.types.training'),
            description: t('experience.descriptions.integra1'),
            skills: ["Git", "Desarrollo de SaaS", "Trabajo en equipo", "Python", "Microsoft Azure", "Microsoft Fabric", "SQL", "ETL"]
        },
        {
            role: t('experience.roles.dataEngineer'),
            company: "Integra Tecnología",
            period: "abr. 2024 - jun. 2024",
            location: "Calatayud, Aragón, España",
            type: t('experience.types.internship'),
            description: t('experience.descriptions.integra2'),
            skills: ["Git", "Desarrollo de SaaS", "Trabajo en equipo", "Python", "Microsoft Azure", "Microsoft Fabric", "SQL", "ETL"]
        }
    ];

    const education = [
        {
            degree: t('experience.roles.dam'),
            school: "IES Emilio Jimeno",
            period: "sept. 2022 - jun. 2024",
            level: t('experience.types.higherDegree'),
            skills: ["JPA", "Java", "SQL", "Programación Orientada a Objetos", "Hibernate", "Spring Boot", "Postgres", "Firebase", "Android Studio", "Kotlin"]
        },
        {
            degree: t('experience.roles.daw'),
            school: "IES Emilio Jimeno",
            period: "sept. 2022 - jun. 2024",
            level: t('experience.types.higherDegree'),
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
                <h2 style={{ textAlign: 'center', marginBottom: '20px', fontSize: '2rem' }}>{t('experience.title')}</h2>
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
                <h2 style={{ textAlign: 'center', marginBottom: '20px', fontSize: '2rem' }}>{t('experience.educationTitle')}</h2>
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
