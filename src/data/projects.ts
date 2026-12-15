export interface Project {
  slug: string;
  decision: string;
  title: string;
  image: string;
  imageAlt: string;
  description: string;
  highlights: string[];
  codeUrl: string | null;
  demoUrl: string | null;
  stack: string[];
  featured: boolean;
}

export const projects: Project[] = [
  {
    title: "Agéndalo Fácil",
    slug: "agendalo-facil",
    decision: "Al guardar una cita, la API vuelve a consultar el horario dentro de una transacción. Si dos clientes compiten por el mismo turno, el segundo puede elegir otro sin perder sus datos.",
    image: "/assets/agendalo-agenda.png",
    imageAlt: "Agenda de Estudio Luna con citas pendientes y confirmadas",
    description:
      "Sistema de reservas para negocios de servicios. El cliente elige una hora desde el móvil y el equipo recibe la solicitud en su agenda.",
    highlights: [
      "Datos y permisos separados por negocio",
      "Control de horarios y reintentos sin duplicar citas",
      "Pruebas de API y recorridos de navegador con Playwright",
    ],
    codeUrl: null,
    demoUrl: "/agendalo-facil/",
    stack: ["ASP.NET Core 10", "SQL Server", "React", "TypeScript"],
    featured: true,
  },
  {
    title: "Mantenimiento de Trabajadores",
    slug: "trabajadores",
    decision: "Antes de guardar un registro, la capa de aplicación verifica si el documento ya existe. Las pruebas con xUnit y Moq permiten comprobar esa regla sin levantar SQL Server.",
    image: "/assets/workers.webp",
    imageAlt: "Listado de trabajadores ficticios con filtros y acciones de edición",
    description:
      "Aplicación desarrollada como prueba técnica para gestionar trabajadores con validaciones de negocio y persistencia estructurada.",
    highlights: [
      "CRUD con fotografía, filtros y validación de documento único",
      "Arquitectura por capas: Web, Application, Domain, Infrastructure y Tests",
      "Procedimientos almacenados y pruebas unitarias con xUnit y Moq",
    ],
    codeUrl: "https://github.com/wartu95/MantenimientoTrabajadores-PruebaTecnica",
    demoUrl: null,
    stack: [".NET 8", "C#", "ASP.NET Core MVC", "SQL Server", "EF Core"],
    featured: true,
  },
  {
    title: "HelpDesk Lite",
    slug: "helpdesk",
    decision: "La interfaz ofrece vistas distintas para clientes y agentes. Las políticas por fila de Supabase limitan qué tickets puede consultar cada usuario incluso si accede directamente a los datos.",
    image: "/assets/helpdesk.webp",
    imageAlt: "Bandeja de soporte con filtros de estado, prioridad y asignación",
    description:
      "MVP para gestionar tickets internos con roles, prioridades, conversación y seguimiento de estados.",
    highlights: [
      "Autenticación con Supabase y rutas protegidas por rol",
      "Políticas RLS para controlar el acceso a tickets y mensajes",
      "Vista administrativa con filtros, búsqueda y asignación",
      "Pruebas funcionales y de seguridad documentadas",
    ],
    codeUrl: "https://github.com/wartu95/HelpDesk_Lite",
    demoUrl: "https://help-desk-lite.vercel.app/",
    stack: ["React", "Supabase", "RLS", "QA", "Vercel"],
    featured: true,
  },
  {
    title: "Focus Guard MCP",
    slug: "focus-guard",
    decision: "Gemini interpreta el mensaje. Las reglas en TypeScript consultan el estado en Firebase y deciden si se admite un nuevo proyecto. Una respuesta ambigua del modelo no debe saltarse la regla de un proyecto activo.",
    image: "/assets/focus-guard-mcp.webp",
    imageAlt: "Diagrama de la aplicación Focus Guard MCP",
    description:
      "Sistema de productividad con reglas de negocio determinísticas, persistencia en Firebase y alertas por WhatsApp.",
    highlights: [
      "Orquestación central en Node.js y TypeScript",
      "IA Gemini usada solo para interpretar lenguaje natural",
      "Restricción de foco: un proyecto activo a la vez",
      "Persistencia en Firestore con auditoría de inactividad",
      "Alertas automáticas mediante Twilio WhatsApp",
    ],
    codeUrl: "https://github.com/wartu95/Focus_Guard_MCP",
    demoUrl: null,
    stack: ["Node.js", "TypeScript", "Firebase", "Gemini", "Twilio"],
    featured: true,
  },
];
