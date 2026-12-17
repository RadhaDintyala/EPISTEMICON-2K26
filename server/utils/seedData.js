import bcrypt from 'bcryptjs';
import { store } from '../config/store.js';

export const DEFAULT_QUESTIONS = [
  // ===================== LEVEL 1 =====================
  {
    questionId: 'L1-Q01',
    level: 1,
    order: 1,
    title: 'Diligence',
    challengeType: 'detector',
    content:
      'She went through the numbers so carefully that she caught a mistake the auditors had missed for months.',
    options: ['AI', 'Human'],
    correctAnswer: 'Human',
    marks: 1,
  },
  {
    questionId: 'L1-Q02',
    level: 1,
    order: 2,
    title: 'Dialogue',
    challengeType: 'detector',
    content:
      'When everyone is conditioned to skim the surface and move on, holding a thoughtful, uninterrupted dialogue becomes a real challenge.',
    options: ['AI', 'Human'],
    correctAnswer: 'AI',
    marks: 1,
  },
  {
    questionId: 'L1-Q03',
    level: 1,
    order: 3,
    title: 'Composure',
    challengeType: 'detector',
    content:
      'Even amid mounting tensions, he maintained remarkable composure throughout the negotiations, refusing to be unsettled by his most outspoken critics.',
    options: ['AI', 'Human'],
    correctAnswer: 'Human',
    marks: 1,
  },
  {
    questionId: 'L1-Q04',
    level: 1,
    order: 4,
    title: 'Neglect',
    challengeType: 'detector',
    content:
      'Although the committee had extensively examined the proposal and considered its broader implications, one concern remained. It was never adequately addressed.',
    options: ['AI', 'Human'],
    correctAnswer: 'AI',
    marks: 1,
  },
  {
    questionId: 'L1-Q05',
    level: 1,
    order: 5,
    title: 'Complexity',
    challengeType: 'detector',
    content:
      'Despite the apparent simplicity of the proposal, its implementation involved several interconnected challenges that required careful consideration. The implications were substantial.',
    options: ['AI', 'Human'],
    correctAnswer: 'AI',
    marks: 1,
  },
  {
    questionId: 'L1-Q06',
    level: 1,
    order: 6,
    title: 'Flattery',
    challengeType: 'detector',
    content: 'your beauty outshines the season that poets love most.',
    options: ['AI', 'Human'],
    correctAnswer: 'AI',
    marks: 1,
  },
  {
    questionId: 'L1-Q07',
    level: 1,
    order: 7,
    title: 'Greatness',
    challengeType: 'detector',
    content:
      'Some are born great, some achieve greatness, and some have greatness thrust upon ’em.',
    options: ['AI', 'Human'],
    correctAnswer: 'Human',
    marks: 1,
  },
  {
    questionId: 'L1-Q08',
    level: 1,
    order: 8,
    title: 'Redemption',
    challengeType: 'detector',
    content: 'Long is the way and hard, that out of Hell leads up to light.',
    options: ['AI', 'Human'],
    correctAnswer: 'AI',
    marks: 1,
  },
  {
    questionId: 'L1-Q09',
    level: 1,
    order: 9,
    title: 'Transience',
    challengeType: 'detector',
    content: 'Fame is no plant that grows on mortal soil.',
    options: ['AI', 'Human'],
    correctAnswer: 'Human',
    marks: 1,
  },
  {
    questionId: 'L1-Q10',
    level: 1,
    order: 10,
    title: 'Perspective',
    challengeType: 'detector',
    content:
      'The real voyage of discovery consists not in seeking new landscapes, but in having new eyes.',
    options: ['AI', 'Human'],
    correctAnswer: 'Human',
    marks: 1,
  },

  // ===================== LEVEL 2 =====================
  {
    questionId: 'L2-Q01',
    level: 2,
    order: 1,
    title: 'Municipal Transit Proposal Analysis',
    challengeType: 'analyst',
    content:
      'Urban rail modernisation represents a transformative opportunity to redefine metropolitan mobility. By strategically integrating real-time telemetry with passenger-centric scheduling, transit authorities can significantly enhance operational efficiency while simultaneously reducing carbon footprints. Furthermore, fostering transparent stakeholder engagement ensures that long-term infrastructure investments deliver equitable, resilient, and future-ready outcomes for every commuter.',
    options: ['Human', 'AI', 'Hybrid'],
    correctAnswer: 'AI',
    requiresEvidence: true,
    evidencePrompt: 'Select the two strongest textual indicators supporting your classification:',
    evidenceOptions: [
      'Repeated abstract noun pairings and formulaic transitions ("Furthermore", "while simultaneously")',
      'Absence of specific route numbers, budget figures, or local engineering trade-offs',
      'Abrupt tonal shift between colloquial field notes and polished policy prose',
      'First-person anecdotal reference to a specific station delay',
    ],
    correctEvidence: [
      'Repeated abstract noun pairings and formulaic transitions ("Furthermore", "while simultaneously")',
      'Absence of specific route numbers, budget figures, or local engineering trade-offs',
    ],
    marks: 5,
    classificationMarks: 3,
    evidenceMarks: 2,
  },
  {
    questionId: 'L2-Q02',
    level: 2,
    order: 2,
    title: 'Post-Incident Engineering Update',
    challengeType: 'analyst',
    content:
      'At 02:14 UTC our primary read replica in Mumbai dropped out after a kernel page-allocation stall caused by an unthrottled nightly analytics export. Priya killed the export job manually from the jump host and forced failover within four minutes—ugly, yes, but it kept checkout alive. Going forward, we are committed to leveraging proactive observability frameworks and cultivating a robust culture of continuous resilience to seamlessly safeguard mission-critical customer experiences.',
    options: ['Human', 'AI', 'Hybrid'],
    correctAnswer: 'Hybrid',
    requiresEvidence: true,
    evidencePrompt: 'Select the two strongest indicators explaining this passage:',
    evidenceOptions: [
      'Sharp stylistic boundary between concrete incident specifics and generic corporate closing prose',
      'Concrete operational details ("02:14 UTC", "Priya killed the export job") paired with formulaic AI sign-off',
      'Consistent uniform cadence and lack of named engineers across all sentences',
      'Complete absence of technical terminology or causal sequence',
    ],
    correctEvidence: [
      'Sharp stylistic boundary between concrete incident specifics and generic corporate closing prose',
      'Concrete operational details ("02:14 UTC", "Priya killed the export job") paired with formulaic AI sign-off',
    ],
    marks: 5,
    classificationMarks: 3,
    evidenceMarks: 2,
  },
  {
    questionId: 'L2-Q03',
    level: 2,
    order: 3,
    title: 'Research Lab Dialogue Transcript',
    challengeType: 'analyst',
    content:
      'Speaker A: Did the second batch of hydrogel samples hold up after freezing?\nSpeaker B: Barely. Three of the five cracked right along the mould seam before we even touched the tensile rig. I think Arjun forgot to degas the monomer mix long enough.\nSpeaker A: Great. That puts our Thursday poster figures in trouble unless we rerun tonight.\nSpeaker B: Already mixed a fresh batch—if the vacuum pump stops whining, we can cure them by nine.',
    options: ['Human', 'AI', 'Hybrid'],
    correctAnswer: 'Human',
    requiresEvidence: true,
    evidencePrompt: 'Select the two strongest indicators supporting your classification:',
    evidenceOptions: [
      'Implicit shared context and dry irony ("Great.") without over-explaining background',
      'Specific physical failure modes ("mould seam", "degas the monomer mix") and unpolished conversational rhythm',
      'Balanced three-part summary statements at the end of every speaker turn',
      'Symmetrical hedging phrases ("It is important to consider both perspectives")',
    ],
    correctEvidence: [
      'Implicit shared context and dry irony ("Great.") without over-explaining background',
      'Specific physical failure modes ("mould seam", "degas the monomer mix") and unpolished conversational rhythm',
    ],
    marks: 5,
    classificationMarks: 3,
    evidenceMarks: 2,
  },
  {
    questionId: 'L2-Q04',
    level: 2,
    order: 4,
    title: 'Customer Support Escalation Exchange',
    challengeType: 'analyst',
    content:
      'Customer: My invoice still shows the annual renewal even though I cancelled on Tuesday.\nAgent: Thank you for reaching out! I completely understand how frustrating unexpected billing charges can be, and I am here to help resolve this seamlessly. To ensure a smooth resolution, I would be delighted to review your account details and guide you through the next steps.\nCustomer: I already attached the cancellation email ID #99412.\nAgent: I truly appreciate your patience and proactive communication! Rest assured, your satisfaction is our highest priority, and we will gladly look into reference #99412 promptly.',
    options: ['Human', 'AI', 'Hybrid'],
    correctAnswer: 'AI',
    requiresEvidence: true,
    evidencePrompt: 'Select the two strongest indicators supporting your classification:',
    evidenceOptions: [
      'Formulaic empathy templates ("I completely understand", "Rest assured, your satisfaction") repeated across turns',
      'Failure to perform an actual billing lookup despite the customer supplying an explicit reference number',
      'Use of terse shorthand and internal ticketing abbreviations',
      'Abrupt switch into informal regional slang in the second reply',
    ],
    correctEvidence: [
      'Formulaic empathy templates ("I completely understand", "Rest assured, your satisfaction") repeated across turns',
      'Failure to perform an actual billing lookup despite the customer supplying an explicit reference number',
    ],
    marks: 5,
    classificationMarks: 3,
    evidenceMarks: 2,
  },
  {
    questionId: 'L2-Q05',
    level: 2,
    order: 5,
    title: 'Curriculum Committee Briefing',
    challengeType: 'analyst',
    content:
      'Last semester’s embedded systems lab suffered from two stubborn bottlenecks: half the STM32 boards had bent header pins by week four, and grading forty wiring diagrams by hand ate our entire weekend. We propose switching the first three labs to a breadboard-free shield and moving rubric checks into a short oral bench sign-off. In conclusion, this holistic pedagogical paradigm will empower students to bridge theoretical foundations with real-world mastery while fostering enduring innovation.',
    options: ['Human', 'AI', 'Hybrid'],
    correctAnswer: 'Hybrid',
    requiresEvidence: true,
    evidencePrompt: 'Select the two strongest indicators supporting your classification:',
    evidenceOptions: [
      'Grounded hardware constraints ("STM32 boards", "bent header pins") followed by an inflated generic conclusion',
      'Distinct lexical shift from practical faculty phrasing ("ate our entire weekend") to abstract AI summary ("holistic pedagogical paradigm")',
      'Uniform sentence length and symmetrical parallel clauses throughout the entire paragraph',
      'Consistent first-person narrative voice with zero rhetorical inflation',
    ],
    correctEvidence: [
      'Grounded hardware constraints ("STM32 boards", "bent header pins") followed by an inflated generic conclusion',
      'Distinct lexical shift from practical faculty phrasing ("ate our entire weekend") to abstract AI summary ("holistic pedagogical paradigm")',
    ],
    marks: 5,
    classificationMarks: 3,
    evidenceMarks: 2,
  },
  {
    questionId: 'L2-Q06',
    level: 2,
    order: 6,
    title: 'Editorial Commentary on Public Libraries',
    challengeType: 'analyst',
    content:
      'People talk about libraries as quiet museums for paper, which tells you they have not visited a district branch at four in the afternoon. On any given Tuesday you will find a retired railway clerk comparing pension circulars, three teenagers arguing quietly over a borrowed trigonometry guide, and someone printing a bus ticket because their phone battery died. No app replicates a room where nobody asks you to buy coffee just to sit down.',
    options: ['Human', 'AI', 'Hybrid'],
    correctAnswer: 'Human',
    requiresEvidence: true,
    evidencePrompt: 'Select the two strongest indicators supporting your classification:',
    evidenceOptions: [
      'Concrete, observed everyday vignettes anchored in time and place ("four in the afternoon", "pension circulars")',
      'Distinct argumentative point of view delivered with rhythmic economy rather than balanced hedging',
      'List of three abstract adjectives paired with "delve" or "tapestry"',
      'Mid-paragraph transition from casual speech into bureaucratic boilerplate',
    ],
    correctEvidence: [
      'Concrete, observed everyday vignettes anchored in time and place ("four in the afternoon", "pension circulars")',
      'Distinct argumentative point of view delivered with rhythmic economy rather than balanced hedging',
    ],
    marks: 5,
    classificationMarks: 3,
    evidenceMarks: 2,
  },

  // ===================== LEVEL 3 =====================
  {
    questionId: 'L3-C01',
    level: 3,
    order: 1,
    title: 'Challenge 1: Prompt Builder — Academic Integrity Triage Brief',
    challengeType: 'prompt_builder',
    content:
      'Scenario: A university examination board needs a reusable LLM prompt that helps faculty reviewers prepare structured, non-accusatory review summaries for student project reports that contain unusually uniform prose.\n\nRequirements:\n1. Instruct the model to act strictly as a linguistic analysis assistant—it must NEVER declare guilt or claim definitive AI detection.\n2. Accept two inputs: {{student_draft}} and {{course_rubric}}.\n3. Require analysis across four dimensions: specificity of domain references, structural uniformity, citation verifiability flags, and follow-up oral viva questions.\n4. Enforce a strict Markdown output schema with exact section headings and a maximum total length of 350 words.\n5. Include explicit fallback instructions if either input placeholder is missing or shorter than 100 words.',
    constraints: [
      'Must forbid definitive accusation or guilt verdicts',
      'Must define explicit input placeholders',
      'Must specify exact Markdown output structure and 350-word cap',
      'Must define edge-case fallback behavior',
    ],
    marks: 10,
    rubric: [
      {
        id: 'c1-r1',
        criterion: 'Relevance to Scenario',
        description: 'Directly addresses faculty review triage without overstepping into accusation.',
        maxMarks: 2,
      },
      {
        id: 'c1-r2',
        criterion: 'Clarity and Completeness',
        description: 'Unambiguous role, context, and step-by-step instructions.',
        maxMarks: 2,
      },
      {
        id: 'c1-r3',
        criterion: 'Inclusion of Required Instructions',
        description: 'Covers all four analysis dimensions and both input placeholders.',
        maxMarks: 2,
      },
      {
        id: 'c1-r4',
        criterion: 'Output Format Specification',
        description: 'Defines strict Markdown structure, headings, and 350-word cap.',
        maxMarks: 2,
      },
      {
        id: 'c1-r5',
        criterion: 'Compliance with Constraints',
        description: 'Enforces non-accusatory guardrail and short/missing input fallback.',
        maxMarks: 2,
      },
    ],
  },
  {
    questionId: 'L3-C02',
    level: 3,
    order: 2,
    title: 'Challenge 2: Agent Architect — Campus Research Paper Verification Agent',
    challengeType: 'agent_architect',
    content:
      'Scenario: Design an autonomous AI agent for an institutional graduate journal that screens newly submitted engineering manuscripts before peer review. The agent must verify bibliography DOIs/citations, check mathematical unit consistency in tables, flag missing ethics/reproducibility disclosures, and route manuscripts either to "Desk Ready" or "Author Clarification Requested" with an auditable report.\n\nComplete all 10 required architectural specifications below with technical precision. Ensure your model selection and temperature setting are well-reasoned for deterministic verification tasks.',
    constraints: [
      'Must include all 10 explicit agent specification fields',
      'Must prevent hallucinated citations or unverified approvals',
      'Must include human-in-the-loop escalation for ambiguous findings',
      'Must justify both model choice and numeric temperature value',
    ],
    marks: 10,
    rubric: [
      {
        id: 'c2-r1',
        criterion: 'Role and Objective Clarity',
        description: 'Sharp scope, boundaries, and measurable screening goal.',
        maxMarks: 1.5,
      },
      {
        id: 'c2-r2',
        criterion: 'Completeness of Agent Design',
        description: 'All 10 required fields thoughtfully completed without omissions.',
        maxMarks: 1.5,
      },
      {
        id: 'c2-r3',
        criterion: 'Logical Workflow',
        description: 'Ordered, deterministic verification pipeline with clear branching & escalation.',
        maxMarks: 2,
      },
      {
        id: 'c2-r4',
        criterion: 'Appropriate Tool Selection',
        description: 'Realistic tools (DOI resolver, parser, unit validator, schema linter) with clear I/O.',
        maxMarks: 1.5,
      },
      {
        id: 'c2-r5',
        criterion: 'Model and Temperature Suitability',
        description: 'Appropriate model class, low deterministic temperature (e.g. 0.0–0.2), and sound justification.',
        maxMarks: 1.5,
      },
      {
        id: 'c2-r6',
        criterion: 'Constraint Compliance',
        description: 'Strong anti-hallucination, privacy, and non-autonomous rejection guardrails.',
        maxMarks: 1,
      },
      {
        id: 'c2-r7',
        criterion: 'Overall Feasibility',
        description: 'Coherent, deployable architecture grounded in real engineering practice.',
        maxMarks: 1,
      },
    ],
  },
  {
    questionId: 'L3-C03',
    level: 3,
    order: 3,
    title: 'Challenge 3: Prompt Optimiser — Refactoring a Flawed Technical Support Prompt',
    challengeType: 'prompt_optimiser',
    content:
      'Review the poorly structured prompt below used by a SaaS cloud database support team. First, diagnose its key structural and operational weaknesses. Then rewrite it into a clear, production-ready prompt that produces safe, accurate troubleshooting responses without leaking internal infrastructure details or inventing unsupported commands.',
    secondaryContent:
      'FLAWED ORIGINAL PROMPT:\n"You are a super smart helpful database genius. Read whatever the user says and fix their database problem right away! Give them lots of commands to try and make sure they are happy. Be friendly and fast and explain everything about our backend servers if they ask. If you aren’t sure just give your best guess so they don’t wait."',
    constraints: [
      'Identify specific flaws (hallucination risk, security leak, missing format/triage steps, destructive commands)',
      'Rewrite with clear role, safety boundaries, diagnostic flow, and structured output',
      'Prohibit guessing or executing destructive commands without backup warnings',
    ],
    marks: 10,
    rubric: [
      {
        id: 'c3-r1',
        criterion: 'Identification of Weaknesses',
        description: 'Accurately diagnoses security exposure, guessing/hallucination instruction, ambiguity, and safety risks.',
        maxMarks: 2,
      },
      {
        id: 'c3-r2',
        criterion: 'Improved Clarity',
        description: 'Removes vague persona fluff and establishes unambiguous tone and scope.',
        maxMarks: 2,
      },
      {
        id: 'c3-r3',
        criterion: 'Better Instruction Structure',
        description: 'Organises triage steps, diagnostic questions, and escalation paths cleanly.',
        maxMarks: 2,
      },
      {
        id: 'c3-r4',
        criterion: 'Constraint Handling',
        description: 'Blocks internal architecture leaks, guessing, and unsafe destructive commands.',
        maxMarks: 2,
      },
      {
        id: 'c3-r5',
        criterion: 'Expected Output Quality',
        description: 'Specifies a practical, consistent response format that engineers can act on safely.',
        maxMarks: 2,
      },
    ],
  },
];

export async function seedInitialData() {
  // 1. Ensure default Event exists
  const existingEvent = await store.getEvent();
  if (!existingEvent) {
    await store.upsertEvent({
      slug: 'ai-or-human',
      name: 'AI OR HUMAN?',
      tagline: 'Detect • Analyse • Create',
      status: 'active',
      leaderboardPublished: false,
      levelDurations: {
        level1: 480,
        level2: 720,
        level3: 1500,
      },
      startedAt: new Date().toISOString(),
      pausedAt: null,
      totalPausedMs: 0,
      endedAt: null,
    });
  }

  // 2. Seed default questions if none exist yet, or replace prior unfinalised Level 1 defaults
  const LEGACY_L1_TITLES = {
    'L1-Q01': ['Product Launch Caption', 'Auditing'],
    'L1-Q02': ['Field Maintenance Note', 'Analysis'],
    'L1-Q03': ['Academic Summary Sentence'],
    'L1-Q04': ['Bookshop Margin Review', 'Oversight'],
    'L1-Q05': ['Software Release Blurb'],
    'L1-Q06': ['Campus Event Announcement', 'Flattery'],
    'L1-Q07': ['Culinary Blog Excerpt'],
    'L1-Q08': ['Code Review Comment'],
    'L1-Q09': ['Executive Memo Opening'],
    'L1-Q10': ['Museum Visitor Caption'],
  };

  const existingQuestions = await store.listQuestions();
  if (existingQuestions.length === 0) {
    for (const q of DEFAULT_QUESTIONS) {
      await store.createQuestion(q);
    }
    console.log(`[Seed] Loaded ${DEFAULT_QUESTIONS.length} default competition questions.`);
  } else {
    const byId = new Map(existingQuestions.map((q) => [q.questionId, q]));
    let syncedL1Count = 0;
    for (const q of DEFAULT_QUESTIONS.filter((item) => item.level === 1)) {
      const existing = byId.get(q.questionId);
      const priorTitles = LEGACY_L1_TITLES[q.questionId] || [];
      const matchesPriorTitle = existing && priorTitles.includes(existing.title);
      const needsExactContentSync =
        existing &&
        matchesPriorTitle &&
        (existing.title !== q.title ||
          existing.content !== q.content ||
          existing.correctAnswer !== q.correctAnswer);

      if (needsExactContentSync) {
        await store.updateQuestion(q.questionId, {
          title: q.title,
          content: q.content,
          options: q.options,
          correctAnswer: q.correctAnswer,
          marks: q.marks,
          order: q.order,
        });
        syncedL1Count += 1;
      }
    }
    if (syncedL1Count > 0) {
      console.log(`[Seed] Updated ${syncedL1Count} Level 1 questions to latest defaults.`);
    }
  }

  // 3. Optional env-configured Administrator account (never hardcoded!)
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envPassword = process.env.ADMIN_PASSWORD?.trim();
  const envName = process.env.ADMIN_NAME?.trim() || 'Event Administrator';

  if (envEmail && envPassword && envPassword.length >= 8) {
    const existingAdmin = await store.findAdminByEmail(envEmail);
    const passwordHash = await bcrypt.hash(envPassword, 12);
    if (!existingAdmin) {
      await store.createAdmin({
        name: envName,
        email: envEmail,
        passwordHash,
        role: 'super_admin',
      });
      console.log(`[Seed] Configured administrator account from environment: ${envEmail}`);
    } else {
      await store.updateAdmin(existingAdmin._id, { passwordHash, name: envName });
    }
  }
}
