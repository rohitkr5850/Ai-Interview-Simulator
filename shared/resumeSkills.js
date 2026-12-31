export const knownResumeSkills = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'PHP', 'Ruby', 'SQL',
  'React', 'Angular', 'Vue', 'Next.js', 'Node.js', 'Express', 'Django', 'Spring Boot', 'HTML', 'CSS',
  'MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'SQLite', 'DynamoDB', 'Elasticsearch',
  'AWS', 'Azure', 'Google Cloud', 'Docker', 'Kubernetes', 'Terraform', 'Linux', 'Git', 'CI/CD',
  'GraphQL', 'REST', 'Kafka', 'RabbitMQ', 'Microservices', 'System Design', 'Machine Learning',
  'TensorFlow', 'PyTorch', 'Pandas', 'NumPy', 'Figma', 'Accessibility', 'Jest', 'Playwright',
];

export const extractKnownSkills = (text) => {
  const content = String(text || '');
  return knownResumeSkills.filter((skill) => {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    return new RegExp(`(^|[^a-z0-9+#.])${escaped}(?=$|[^a-z0-9+#.])`, 'i').test(content);
  });
};
