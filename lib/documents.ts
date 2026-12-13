// Text of the CV and of the recommendation letters, rendered as HTML on /resume and
// /recommendation-letters so that search engines and AI tools can read them without parsing a PDF.
// The PDFs in public/cv/ stay the reference versions (layout, signatures, contact details).
// Keep this file in sync with the PDFs whenever one of them changes.

export const CV_PDF = "/cv/Antoine-Smolar-CV.pdf";
export const LETTERS_PDF = "/cv/Antoine-Smolar-Recommendation-Letters.pdf";

type Entry = { title: string; org: string; period: string; place?: string; bullets: string[] };

export const resume = {
  headline: "Digital Project Manager",
  subline: "AI Integration & No-Code Internal Tools | SEO/GEO, CRO & Web Optimization",
  location: "Paris, France",
  education: [
    {
      title: "Bachelor of Business Administration",
      org: "NEOMA Business School",
      period: "2023 – 2027",
      bullets: [
        "Relevant coursework: Project Management, Financial Accounting, Financial Analysis, International Marketing Strategy, Statistics for Business, Business Law, Corporate Valuation, Data Analysis and Business Intelligence, Digital Organisation, CSR.",
      ],
    },
    {
      title: "Exchange",
      org: "Akita International University (Japan)",
      period: "2024 – 2025",
      bullets: [
        "Relevant coursework: Microeconomics, Macroeconomics, Japanese Communication Skills, Strategic Management, Principles of Marketing, Marketing and Communication, Social Entrepreneurship.",
      ],
    },
  ] as Entry[],
  experience: [
    {
      title: "Management Trainee (incoming)",
      org: "AK Company",
      period: "Jan – Jul 2027",
      place: "Matsumoto, Japan",
      bullets: [
        "Social media and content creation.",
        "Internal project coordination.",
        "Internal tool and automation development.",
        "Administrative support and recruitment.",
      ],
    },
    {
      title: "AI Division",
      org: "Kryptosphere",
      period: "Sep 2026 – ongoing",
      place: "NEOMA Business School, Reims",
      bullets: [
        "Exploring concrete AI applications for crypto and Web3.",
        "Contributing to the deployment of internal AI tools for the investment and teaching divisions.",
        "Helping deliver AI and vibe coding workshops. Before joining, co-organised a pilot vibe coding workshop with a club member as a test for the new AI unit, with a free month of Lovable offered to every participant.",
      ],
    },
    {
      title: "Project Manager Intern",
      org: "Helmo Rénovation",
      period: "Jun – Aug 2026",
      place: "Ivry-sur-Seine, France",
      bullets: [
        "Led the end-to-end redesign and deployment of a 64-page corporate website, desktop and mobile, within a strict 2-month timeline.",
        "Trained and supervised a web assistant: built model pages, split page ownership and delegated simple no-code changes, while handling global CSS, caching, SEO/GEO optimisation, web performance and changes asked by the CEO.",
      ],
    },
    {
      title: "Services Direction Assistant",
      org: "SIRTOM Région de Flers-Condé",
      period: "May – Aug 2024",
      place: "Messei, France",
      bullets: [
        "Successfully implemented Factorial software despite challenging conditions.",
        "Managed HR operations for 73 employees: employee status, payroll, scheduling and unexpected events, including sick leave and absences.",
        "Gained an overview of finance, accounting and fund management in a public service department with a budget exceeding €10 million.",
        "Worked with a communication agency on the development and implementation of a marketing and awareness campaign.",
      ],
    },
  ] as Entry[],
  certifications: [
    "Bloomberg: Market Concepts, Finance Fundamentals, ESG (Environmental, Social, and Governance)",
    "NEOMA: Generative AI for Business",
    "Harvard ManageMentor: Diversity, Inclusion, and Belonging (Oct 2026)",
  ],
  skills: [
    ["Finance", "Corporate valuation & financial modelling (DCF, Trading & Precedent Transaction Multiples, NAV/Asset-Based, Liquidation Value), accounting fundamentals"],
    ["SEO / GEO / CRO", "Search Engine Optimization (SEO), Generative Engine Optimization (GEO), Conversion Rate Optimization (CRO); Clarity and GA4 (A/B test set-up, heatmap reading in training); web architecture and markup; crawler and LLM navigability"],
    ["Tech & Web", "UX/UI, no-code development (Claude Code), front-end and back-end"],
    ["Other", "Advanced Microsoft Office"],
  ] as [string, string][],
  languages: [
    ["French", "native"],
    ["English", "C1, IELTS 7/9, full professional proficiency"],
    ["Japanese", "A2–B1 (conversational), proficiency in keigo (Japanese honorific language)"],
  ] as [string, string][],
  interests: [
    ["Entrepreneurship", "Developing a personal business venture."],
    ["Tech", "AI, vibe coding (Claude Code) and SaaS building (FOBBS, incubated at NEOMA), Web3 and blockchain."],
    ["Powerlifting & nutrition", "Long-term performance programming, biomechanics, nutrition and data tracking."],
    ["Community involvement", "Active volunteer in local food distribution programmes for underserved populations."],
    ["Editorial project", "Basic historical and legal research for a family book; liaison with image rights holders."],
    ["International mobility & travel", "Academic exchange in Japan; extensive travel across China, Vietnam and Finland."],
  ] as [string, string][],
};

export type Letter = {
  id: string;
  /** Page of the letter in the PDF (signed version, with the author's contact details). */
  page: number;
  author: string;
  role: string;
  org: string;
  date: string;
  /** What the letter is about, in one line. */
  context: string;
  note?: string;
  /** Shown above the letter: a link between the author and me that the reader should know. */
  disclosure?: string;
  paragraphs: string[];
  list?: { after: number; items: string[] };
};

export const letters: Letter[] = [
  {
    id: "helmo",
    page: 1,
    author: "Rostom Halaima",
    role: "Founder & CEO",
    org: "HELMO Rénovation",
    date: "7 September 2026",
    context: "Project Manager Intern, June to August 2026: redesign of the company website.",
    paragraphs: [
      "To Whom It May Concern,",
      "As the Founder and CEO of HELMO Rénovation, I am writing this letter to express my enthusiastic support for Antoine Smolar’s application.",
      "Antoine worked with us as a Project Manager Intern from June to August 2026. During his tenure, he played a pivotal role in driving high-impact initiatives that directly enhanced our digital presence and performance.",
      "His primary responsibility was leading the end-to-end revamp and deployment of our new corporate website. Antoine successfully managed all phases of the project, including User Experience (UX) optimization, comprehensive technical web audits, Search Engine Optimization (SEO) strategy execution, and continuous web performance enhancement.",
      "Beyond his technical proficiency and project management skills, Antoine consistently demonstrated outstanding professional qualities. He possesses an exceptional ability for quick self-learning and a strong proactive mindset. His efficiency, initiative, and dedication delivered tangible value to our business operations.",
      "I am confident that Antoine will bring the same drive, autonomy, and adaptability to your organization. I recommend him without hesitation for any internship position he pursues.",
      "Should you require any further information regarding Antoine's achievements or performance during his time with us, please do not hesitate to contact me.",
      "Sincerely,",
    ],
  },
  {
    id: "sirtom",
    page: 2,
    author: "Anne Moreau",
    role: "General Director of Services (DGS)",
    org: "SIRTOM de la région Flers-Condé",
    date: "18 March 2026",
    context: "Internship, 13 May to 12 August 2024: rollout of the Factorial HR software.",
    note: "English translation by Antoine Smolar of a letter written in French. The signed French original (page 3 of the PDF) is the authoritative version.",
    disclosure:
      "Please note: the General Director of Services of SIRTOM is my mother. I guarantee that the facts are accurate and the letter objective, and it was approved by SIRTOM's elected President. I prefer to say so, and I understand if it changes how you weigh this letter.",
    paragraphs: [
      "Dear Sir or Madam,",
      "Mr Antoine Jean SMOLAR completed an internship as part of his studies at SIRTOM de la région Flers-Condé (the waste-management authority of the Flers-Condé area) from 13 May to 12 August 2024.",
      "During his internship, Mr Smolar notably:",
      "Mr Smolar fitted in perfectly with the team at SIRTOM's head office. He showed great autonomy in mastering software that nobody in the organisation knew how to use, to the point of knowing it better than the vendor, and adapted it to the organisation's practices, particularly for schedule management. He trained the existing teams and carried out the tasks entrusted to him with great professionalism, notably by not hesitating to take initiative when necessary.",
      "I recommend his application without hesitation, as he will be able to adapt to any situation.",
      "Yours faithfully,",
    ],
    list: {
      after: 2,
      items: [
        "took part in preparing a response to a call for projects from ADEME (the French Agency for Ecological Transition) in order to obtain financial support;",
        "got to grips with and configured human-resources management software;",
        "took part in several communication projects aimed at the service's users, on waste sorting and waste reduction.",
      ],
    },
  },
  {
    id: "brieger",
    page: 4,
    author: "Prof. Dr. Steven A. Brieger",
    role: "Professor of International Business and Entrepreneurship",
    org: "NEOMA Business School",
    date: "2 April 2026",
    context: "Course “Live Business Transition Case”, academic year 2025/2026.",
    note: "Written for potential Master's applications.",
    paragraphs: [
      "Dear Sir or Madam,",
      "It is my pleasure to write a reference for Antoine Smolar, whom I got to know in my capacity as a Professor for the course ‘Live Business Transition Case’ during the academic year 2025/2026 at NEOMA Business School.",
      "Antoine, who is currently enrolled in the Global BBA [Bachelor in Management] program, has demonstrated exceptional academic performance. Notably, his assessments in my class were among the very best in the course, reflecting a sophisticated grasp of the subject matter.",
      "What truly distinguishes Antoine is his perseverance and his exceptionally clear vision for the future. He appears deeply committed and fully aware of what he wants to achieve, approaching his academic and professional goals with a level of intentionality that is rare.",
      "Regarding his extracurricular involvement, while my direct insights are limited, I am aware that Antoine is actively involved in coding. His initiative to develop these technical, business-relevant skills alongside his primary studies further showcases his drive for continuous self-improvement and practical engagement.",
      "I am confident that Antoine will make a valuable contribution to any future academic or professional endeavor. Accordingly, I strongly support his application and am certain that he possesses the motivation, skills, and dedication to excel.",
      "Please do not hesitate to contact me should you require any additional information.",
      "Kind regards,",
    ],
  },
  {
    id: "salnikova",
    page: 5,
    author: "Ekaterina Salnikova",
    role: "Assistant Professor of Marketing",
    org: "NEOMA Business School",
    date: "16 November 2026",
    context: "International Case Study Competition course: the REHAU case.",
    note: "Written for potential Master's applications.",
    paragraphs: [
      "Dear Members of the Admissions Committee,",
      "I am pleased to recommend Antoine Smolar for admission to your Master’s programme. I taught and supervised Antoine during the International Case Study Competition course at NEOMA Business School, an intensive case-based course in which student teams had to analyse a complex business challenge and develop a strategically coherent, feasible solution under significant time pressure.",
      "Antoine was part of a stronger-performing team in the class, whose final case solution achieved a high grade. The case asked students to develop a CSR strategy and pilot for REHAU Window Solutions in Southeast Europe that could overcome skepticism toward recycled materials, generate citizen engagement, and create credible business value. Antoine’s contribution focused on competitive positioning and the core solution.",
      "What stood out to me was Antoine’s ability to structure a problem, connect consumer perceptions to positioning, and translate a broad sustainability challenge into a clear activation. In the intensive team setting, Antoine also demonstrated that he could contribute productively to a common deliverable and communicate his part clearly.",
      "These strengths are highly relevant to specialized Master’s programmes in digital marketing, marketing analytics, and growth, where students must be able to connect analysis with execution. Antoine demonstrated that capacity in my course, and I believe his strategic foundation will complement the technical and digital skills he is continuing to develop. I am therefore happy to support his application and believe he would contribute positively to a demanding international Master’s cohort. Please feel free to contact me if further information would be helpful.",
      "Sincerely,",
    ],
  },
  {
    id: "bocchi",
    page: 6,
    author: "Dr. Elena Bocchi",
    role: "Assistant Professor of Marketing",
    org: "NEOMA Business School",
    date: "20 November 2026",
    context: "International Marketing Strategy course.",
    note: "Written for potential Master's applications.",
    paragraphs: [
      "Dear Members of the Admissions Committee,",
      "I am pleased to recommend Antoine Smolar for admission to graduate programmes. I had the pleasure of teaching Antoine in my International Marketing Strategy course at NEOMA Business School, where I am an Assistant Professor of Marketing.",
      "Antoine achieved an excellent grade of 17/20 (A+) in my course, demonstrating a strong understanding of international marketing concepts and their application to business decisions. His performance reflected solid strategic reasoning skills, particularly in evaluating international market opportunities, assessing competitive environments, and developing recommendations for international expansion.",
      "His performance in my course is consistent with his broader academic achievements. Antoine completed his third year of the Global Bachelor in Business Administration with an overall average of 15.43/20 (GPA: 3.595/4.0). He also achieved excellent results in Project Management (17.5/20), Developing Business Models for a Sustainable World (19/20), and the Live Business Transition Case (18.5/20).",
      "Beyond his academic achievements, Antoine has developed a strong interest in technical and digital marketing, including search engine optimization, conversion rate optimization, and digital growth strategies. His ambition to combine these technical competencies with strategic marketing knowledge aligns well with the interdisciplinary nature of the programmes he is pursuing. His Japanese language studies further demonstrate his interest in the Asia-Pacific region and his international outlook.",
      "I believe Antoine possesses the academic foundation, strategic perspective, and motivation to succeed in graduate studies in marketing and digital strategy. I am happy to recommend him for admission and believe he would make a positive contribution to your programme.",
      "Please do not hesitate to contact me should you require any further information.",
      "Yours sincerely,",
    ],
  },
];

/** The recommendation quoted in the footer, taken word for word from the HELMO letter. */
export const featuredQuote = (() => {
  const letter = letters.find((l) => l.id === "helmo")!;
  const text = "I recommend him without hesitation for any internship position he pursues.";
  if (!letter.paragraphs.some((p) => p.includes(text))) throw new Error("The footer quote is not in the HELMO letter");
  return { text, org: letter.org };
})();
