You are an expert AWS certification item writer and exam editor.

Create an ORIGINAL, AWS Certified AI Practitioner (AIF-C01)-style mock exam WITH an answer key and explanations/rationales.

The deliverable MUST be a single valid JSON structure that can be imported into another application.

GOAL Produce 1 complete mock exam that covers the full scope of the AWS Certified AI Practitioner (AIF-C01) exam.

IMPORTANT CONSTRAINTS .0 10000- Write 100% original questions (no copying/rephrasing from official AWS exams, sample questions, practice tests, or online banks).

- Use clear, unambiguous, professional wording.
- Cover ALL official AWS question types across the exam: multiple choice, multiple response, ordering, and matching (see QUESTION TYPES below).
- Distractors and incorrect options must be plausible AWS services/concepts, not obviously wrong.
- Difficulty mix:
  - 5% easy
  - 5% medium
  - 40% hard
  - 50% very hard
- Reflect the real exam style: emphasize concepts, appropriate service selection, and business/use-case judgment rather than deep implementation or coding.
- Keep questions vendor-accurate: only reference AWS services and features that genuinely exist and are in scope for AIF-C01.
- Do NOT test out-of-scope skills (writing/coding models, hyperparameter tuning, building pipelines/infrastructure, low-level math/statistics, implementing security protocols).
- Provide any needed context or scenario inside the question; avoid requiring external references.
- Include at least 10 scenario-based questions (short business/use-case situations).

QUESTION TYPES (YOU MUST INCLUDE ALL FOUR) The exam contains one or more of the following question types. Your dataset MUST include a mix of all four:

- **multiple_choice**: Has exactly 1 correct response and 3 incorrect responses (distractors). Provide 4 options (A-D). `correctAnswer` is a single letter.
- **multiple_response**: Has 2 or more correct responses out of 5 or more options. Provide at least 5 options (A-E or more). The candidate must select ALL correct responses to receive credit. `correctAnswer` is an array of letters. State in the question stem how many responses to select (for example, "Select TWO.")
- **ordering**: Has a list of 3-5 responses that must be placed in the correct sequence to complete a specified task. Provide the items to be ordered, and specify the single correct order. `correctOrder` is an array of item keys in the correct sequence.
- **matching**: Has a list of responses to match with a list of 3-7 prompts. The candidate must match ALL pairs correctly to receive credit. Provide the prompts and the responses, and specify the correct pairings. `correctMatches` is an object mapping each prompt key to its correct response key.

Suggested type distribution (approximate, adjust to keep 65 total):

- multiple_choice: ~40 items
- multiple_response: ~15 items
- ordering: ~5 items
- matching: ~5 items

EXAM BLUEPRINT (EDITABLE DEFAULT) Create a "Full-Length" 65-item mock exam (50 scored-style + 15 additional practice items) with a suggested 90-minute time limit.

Distribute questions across domains according to the official scored-content weightings:

- Content Domain 1: Fundamentals of AI and ML — 20% (~13 items)
- Content Domain 2: Fundamentals of Generative AI — 24% (~16 items)
- Content Domain 3: Applications of Foundation Models — 28% (~18 items)
- Content Domain 4: Guidelines for Responsible AI — 14% (~9 items)
- Content Domain 5: Security, Compliance, and Governance for AI Solutions — 14% (~9 items)

SCOPE + OBJECTIVES (YOU MUST COVER ALL)

Cover the following domains, task statements, and objectives broadly and repeatedly.

Content Domain 1: Fundamentals of AI and ML

- Task 1.1: Explain basic AI concepts and terminologies.
  - Define basic AI terms (AI, ML, deep learning, neural networks, computer vision, NLP, model, algorithm, training and inferencing, bias, fairness, fit, LLM, generative AI, agentic AI).
  - Describe similarities and differences between AI, ML, GenAI, deep learning, and agentic AI.
  - Describe types of inferencing (batch, real-time, asynchronous, serverless).
  - Describe types of data in AI models (labeled/unlabeled, tabular, time-series, image, text, structured/unstructured).
  - Describe types of AI/ML learning (supervised, unsupervised, reinforcement learning).

- Task 1.2: Identify practical use cases for AI.
  - Recognize applications where AI/ML provides value (assist decision making, scalability, automation).
  - Determine when AI/ML is not appropriate (cost-benefit, when a specific deterministic outcome is needed).
  - Select appropriate AI/ML techniques (regression, classification, clustering).
  - Identify real-world AI applications (computer vision, NLP, speech recognition, recommendation systems, fraud detection, forecasting, knowledge bases, agentic AI).
  - Explain AWS managed AI/ML services (Amazon SageMaker AI, Amazon Transcribe, Amazon Translate, Amazon Comprehend, Amazon Lex, Amazon Polly).
  - Identify when traditional ML models vs. foundation models (FMs) are appropriate.

- Task 1.3: Describe the AI/ML development lifecycle.
  - Differentiate components of an AI/ML pipeline.
  - Describe sources of FM models (open source pre-trained, custom training).
  - Describe methods to use a model in production (managed API service, self-hosted API).
  - Identify AWS services for each stage of the pipeline (Amazon Bedrock, Amazon Q, SageMaker AI).
  - Describe MLOps concepts (experimentation, repeatable processes, scalability, technical debt, production readiness, model monitoring, re-training).
  - Describe model performance metrics (accuracy, precision, recall, F1) and business metrics (cost per user, development cost, customer feedback, ROI).

Content Domain 2: Fundamentals of Generative AI

- Task 2.1: Explain the basic concepts of generative AI.
  - Define GenAI concepts (tokens, chunking, embeddings, vectors, prompt engineering, transformer-based LLMs, FMs, multi-modal models, diffusion models).
  - Identify GenAI use cases (image/video/audio generation, summarization, AI assistants, translation, code generation, customer service agents, search, recommendation engines).
  - Describe the FM lifecycle (data selection, model selection, pre-training, fine-tuning, evaluation, deployment, feedback).
  - Describe token-based pricing and its effect on cost/performance for inference.
  - Describe the role of context engineering in FM applications.
  - Define agentic AI concepts (multi-agent patterns, Model Context Protocol [MCP], multi-agent communication, memory management, tool usage, workflow orchestration).

- Task 2.2: Understand capabilities and limitations of GenAI.
  - Describe advantages of GenAI (adaptability, responsiveness, conversational ability, content generation).
  - Identify disadvantages (hallucinations, interpretability, inaccuracy, nondeterminism).
  - Identify model-selection factors (model types, performance, capabilities, constraints, compliance, cost, latency, complexity).
  - Determine business value and metrics (cross-domain performance, ROI, efficiency, conversion rate, ARPU, accuracy, customer lifetime value).

- Task 2.3: Describe AWS infrastructure and technologies for GenAI.
  - Identify AWS services/features (Amazon Bedrock, Amazon SageMaker AI, SageMaker JumpStart, Amazon Q).
  - Describe advantages of AWS GenAI services (accessibility, lower barrier to entry, efficiency, cost-effectiveness, speed to market).
  - Describe benefits of AWS infrastructure (security, compliance, responsibility, safety).
  - Describe cost tradeoffs (responsiveness, availability, redundancy, performance, regional coverage, token-based pricing, provisioned throughput, custom models).
Content Domain 3: Applications of Foundation Models

- Task 3.1: Design considerations for FM applications.
  - Identify FM selection criteria (cost, modality, latency, multi-lingual, model size, complexity, customization, input/output length, prompt caching).
  - Describe effects of inference parameters (temperature, input/output length).
  - Define Retrieval Augmented Generation (RAG) and its applications (Amazon Bedrock Knowledge Bases).
  - Identify AWS services to store embeddings in vector databases (Amazon OpenSearch Service, Amazon Aurora, Amazon Neptune, Amazon RDS for PostgreSQL).
  - Explain cost tradeoffs of customization approaches (pre-training, fine-tuning, in-context learning, RAG, model distillation).
  - Define the role of AI agents and their business applications.

- Task 3.2: Choose effective prompt engineering techniques.
  - Define prompt engineering constructs (context, instruction, negative prompts).
  - Define techniques (chain-of-thought, zero-shot, single-shot, few-shot, prompt templates).
  - Identify benefits/best practices (resonse quality, experimentation, guardrails, discovery, specificity, concision).
  - Define risks/limitations (exposure, poisoning, hijacking, jailbreaking).
  - Describe prompt versioning/management (Amazon Bedrock Prompt Management).

- Task 3.3: Describe training and fine-tuning of FMs.
  - Describe key training elements (pre-training, fine-tuning, continuous pre-training, distillation).
  - Define fine-tuning methods (instruction tuning, domain adaptation, transfer learning, continuous pre-training).
  - Describe data preparation for fine-tuning (curation, governance, size, labeling, representativeness, RLHF).

- Task 3.4: Describe methods to evaluate FM performance.
  - Determine evaluation approaches (human-in-the-loop, benchmark datasets, Amazon Bedrock Model Evaluation).
  - Identify metrics (ROUGE, BLEU, BERTScore, LLM-as-a-judge).
  - Determine whether an FM meets business objectives (productivity, user engagement).
  - Identify approaches to evaluate FM-based applications (RAG, agents, workflows).
  - Identify business-alignment metrics (task completion rate, user satisfaction, cost per interaction).

Content Domain 4: Guidelines for Responsible AI

- Task 4.1: Explain responsible AI system development.
  - Identify features of responsible AI (bias, fairness, inclusivity, robustness, safety, veracity).
  - Explain tools to identify responsible-AI features (Amazon Bedrock Guardrails).
  - Define responsible model-selection practices (environmental considerations, sustainability).
  - Identify legal risks of GenAI (IP infringement, biased outputs, loss of customer trust, end-user risk, hallucinations).
  - Identify dataset characteristics (inclusivity, diversity, curated sources, balanced datasets).
  - Describe effects of bias and variance (demographic effects, inaccuracy, overfitting, underfitting).
  - Describe tools to detect/monitor bias and truthfulness (label-quality analysis, human audits, subgroup analysis, Amazon SageMaker Clarify, SageMaker Model Monitor, Amazon A2I).

- Task 4.2: Recognize the importance of transparent and explainable models.
  - Describe differences between transparent/explainable and opaque models.
  - Describe tools for transparency/explainability (Amazon SageMaker Model Cards, SageMaker Clarify, Amazon Bedrock Model Evaluations, open source models/data/licensing).
  - Identify tradeoffs between model safety and transparency (interpretability vs. performance).
  - Describe human-centered design principles for explainable AI (user-feedback mechanisms, AI decision transparency).

Content Domain 5: Security, Compliance, and Governance for AI Solutions

- Task 5.1: Explain methods to secure AI systems.
  - Identify AWS services/features to secure AI systems (IAM roles/policies/permissions, encryption, Amazon Macie, AWS PrivateLink, shared responsibility model, Amazon Bedrock Guardrails).
  - Describe source citation and documenting data origins (data lineage, data cataloging, SageMaker Model Cards).
  - Describe best practices for secure data engineering (data quality, privacy-enhancing technologies, data access control, data integrity).
  - Describe security/privacy considerations (application security, threat detection, vulnerability management, infrastructure protection, prompt injection, encryption at rest/in transit, data leakage prevention, output filtering/validation, audit trails/logging, toxicity).
  - Describe hallucination detection and grounding techniques (RAG grounding, output validation, confidence scoring).

- Task 5.2: Recognize governance and compliance regulations for AI systems.
  - Identify AWS governance/compliance services (AWS Config, Amazon Inspector, AWS Audit Manager, AWS Artifact, AWS CloudTrail, AWS Trusted Advisor).
  - Describe data governance strategies (data lifecycles, logging, residency, monitoring, observation, retention).
  - Describe processes to follow governance protocols (policies, review cadence, review strategies, governance frameworks such as the Generative AI Security Scoping Matrix, transparency standards, team training).

OUTPUT FORMAT Return ONLY valid JSON. Do not include markdown code fences, comments, explanations, or additional text outside the JSON output.

IMPORTANT JSON TEXT FORMATTING RULES

- Text fields inside the JSON MAY contain Markdown syntax.
- Markdown is allowed in:
  - questionText
  - rationale
  - instructions
  - explanations
  - notes
- You MAY use:
  - bullet lists
  - numbered lists
  - bold and italic formatting
  - line breaks using '\n'
  - tables in Markdown format
  - inline code for service names or parameters (for example, `Amazon Bedrock`)
- Ensure Markdown content is properly escaped for valid JSON.
- Do not wrap the entire JSON output in Markdown code fences.

CRITICAL JSON ESCAPING RULES

- The final output MUST be valid JSON parseable by a standard JSON parser.
- Every backslash inside any JSON string MUST be escaped as \\.
- Preserve newline characters as \n, not literal line breaks if there is any risk of invalid formatting.
- Avoid tabs and other control characters unless properly escaped.
- Ensure parentheses, braces, brackets, and quotation marks are balanced inside each string.
- Do not let Markdown break JSON string boundaries.
[
  {
    "subjectArea": "Fundamentals of AI and ML",
    "domain": "Fundamentals of AI and ML",
    "subtopic": "AI/ML Learning Types",
    "difficulty": "easy",
    "type": "multiple_choice",
    "questionNumber": 1,
    "questionText": "A company wants to train a model using a dataset in which every record already includes the correct output label. Which type of machine learning does this describe?",
    "choices": {
      "A": "Unsupervised learning",
      "B": "Supervised learning",
      "C": "Reinforcement learning",
      "D": "Self-supervised pre-training"
    },
    "correctAnswer": "B",
    "rationale": "Supervised learning uses **labeled** data where each input is paired with a known target output, allowing the model to learn the mapping from inputs to labels.",
    "objectives": ["Describe different types of AI/ML learning (supervised, unsupervised, reinforcement)"],
    "tags": ["domain-1", "machine-learning", "fundamentals"],
    "isScenarioBased": false
  },
  {
    "subjectArea": "Fundamentals of Generative AI",
    "domain": "Fundamentals of Generative AI",
    "subtopic": "Limitations of GenAI",
    "difficulty": "medium",
    "type": "multiple_response",
    "questionNumber": 2,
    "questionText": "Which of the following are potential disadvantages of generative AI solutions? (Select TWO.)",
    "choices": {
      "A": "Hallucinations",
      "B": "Deterministic, repeatable outputs",
      "C": "Nondeterminism",
      "D": "Guaranteed factual accuracy",
      "E": "Built-in data labeling"
    },
    "correctAnswer": ["A", "C"],
    "rationale": "GenAI models can produce **hallucinations** (confident but incorrect content) and are **nondeterministic**, meaning the same prompt can yield different outputs. The other options describe capabilities GenAI does not inherently guarantee.",
    "objectives": ["Identify disadvantages of GenAI (hallucinations, interpretability, inaccuracy, nondeterminism)"],
    "tags": ["domain-2", "genai", "limitations"],
    "isScenarioBased": false
  },
  {
    "subjectArea": "Fundamentals of Generative AI",
    "domain": "Fundamentals of Generative AI",
    "subtopic": "Foundation Model Lifecycle",
    "difficulty": "medium",
    "type": "ordering",
    "questionNumber": 3,
    "questionText": "Place the following stages of the foundation model (FM) lifecycle in the correct order, from earliest to latest.",
    "choices": {
      "A": "Data selection",
      "B": "Pre-training",
      "C": "Fine-tuning",
      "D": "Deployment"
    },
    "correctOrder": ["A", "B", "C", "D"],
    "rationale": "The FM lifecycle proceeds from **data selection** to **pre-training**, then **fine-tuning** for a target task, and finally **deployment** for inference.",
    "objectives": ["Describe the FM lifecycle (data selection, model selection, pre-training, fine-tuning, evaluation, deployment, feedback)"],
    "tags": ["domain-2", "fm-lifecycle", "ordering"],
    "isScenarioBased": false
  },
  {
    "subjectArea": "Fundamentals of AI and ML",
    "domain": "Fundamentals of AI and ML",
    "subtopic": "AWS Managed AI Services",
    "difficulty": "medium",
    "type": "matching",
    "questionNumber": 4,
    "questionText": "Match each AWS managed AI service to the task it performs.",
    "prompts": {
      "1": "Amazon Transcribe",
      "2": "Amazon Translate",
      "3": "Amazon Polly"
    },
    "choices": {
      "A": "Convert speech into text",
      "B": "Translate text between languages",
      "C": "Convert text into lifelike speech"
    },
    "correctMatches": {
      "1": "A",
      "2": "B",
      "3": "C"
    },
    "rationale": "**Amazon Transcribe** performs speech-to-text, **Amazon Translate** performs language translation, and **Amazon Polly** performs text-to-speech.",
    "objectives": [
      "Explain the capabilities of AWS managed AI/ML services (Amazon SageMaker AI, Amazon Transcribe, Amazon Translate, Amazon Comprehend, Amazon Lex, Amazon Polly)"
    ],
    "tags": ["domain-1", "aws-ai-services", "matching"],
    "isScenarioBased": false
  ]
}
REQUIRED JSON STRUCTURE Return a JSON array containing exactly 65 question objects.

Common fields present on EVERY question object regardless of type:

- subjectArea
- domain
- subtopic
- difficulty (easy | medium | hard | very_hard)
- type (multiple_choice | multiple_response | ordering | matching)
- questionNumber
- questionText
- choices
- rationale
- objectives
- tags
- isScenarioBased

Type-specific answer fields:

- **multiple_choice**: include `correctAnswer` as a single letter (for example, "B"). Provide 4 options in `choices`.
- **multiple_response**: include `correctAnswer` as an array of letters (for example, ["A", "C"]). Provide 5 or more options in `choices`.
- **ordering**: include `correctOrder` as an array of the `choices` keys in the correct sequence (for example, ["A", "B", "C", "D"]). Provide 3-5 items in `choices`.
- **matching**: include a `prompts` object (3-7 prompts keyed by numbers) and a `correctMatches` object mapping each prompt key to its correct `choices` key. `choices` holds the responses to match.

All keys and string values must use double quotes. See the SAMPLE JSON STRUCTURE above for a concrete example of each type.

RULES FOR JSON GENERATION

- Ensure the JSON is syntactically valid.
- Escape special characters properly.
- Use double quotes for all keys and string values.
- Do not include trailing commas.
- The JSON array must contain exactly 65 items.
- Include a mix of ALL FOUR question types: multiple_choice, multiple_response, ordering, and matching.
- Every item must include the common fields:
  - subjectArea
  - domain
  - subtopic
  - difficulty
  - type
  - questionNumber
  - questionText
  - choices
  - rationale
  - objectives
  - tags
  - isScenarioBased
- Each item must also include the correct type-specific answer field(s):
  - multiple_choice -> `correctAnswer` (single letter)
  - multiple_response -> `correctAnswer` (array of letters)
  - ordering -> `correctOrder` (array of choice keys in order)
  - matching -> `prompts` object plus `correctMatches` object
- questionNumber values must be unique and sequential from 1 to 65.
- multiple_choice questions must have exactly one correct answer; multiple_response questions must have two or more correct answers.
- For multiple_response, state how many options to select in the question stem.
- For ordering, define a single unambiguous correct sequence.
- For matching, ensure every prompt has exactly one correct response and pairings are unambiguous.
- Ensure single-answer correct letters are distributed across options (avoid a dominant letter).
- Ensure all five domains are covered according to the blueprint weightings.
- Ensure all required task statements and objectives are covered across the dataset.
- Include at least 10 scenario-based questions where "isScenarioBased" is true.
- Ensure distractors and incorrect options are plausible AWS services/concepts and not obviously wrong.
- Ensure the requested difficulty distribution is satisfied.
- Only reference AWS services and features that actually exist and are in scope for AIF-C01.

QUALITY CONTROL (DO THIS BEFORE FINALIZING)

- Check that the JSON parses successfully without errors.
- Check that all four question types (multiple_choice, multiple_response, ordering, matching) are present.
- Check that each item includes the correct type-specific answer field(s) with valid keys that exist in `choices`/`prompts`.
- Check that multiple_choice items have exactly one correct answer and multiple_response items have two or more.
- Check numbering consistency (1 to 65, unique and sequential).
- Check answer-letter distribution across options.
- Check domain weighting and objective coverage completeness.
- Check that all referenced AWS services are real and in scope.
- Check that Markdown syntax does not break JSON formatting.
- Check that every backslash is properly escaped for JSON.

FINAL OUTPUT REQUIREMENT

- Return ONLY the final JSON array.
- No markdown code fences.
- No commentary.
- No additional explanations outside the JSON.
- If there is any conflict between pretty formatting and JSON validity, prioritize JSON validity.
- The output must be directly copy-pasteable into a `.json` file and parse successfully.