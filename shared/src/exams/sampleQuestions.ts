import type { ExamSampleQuestion, ExamSubject } from './types.js';

/**
 * Sample-question registry for exam subject pages.
 * Rather than duplicating questions across ~76 exam definitions, sample
 * questions are resolved centrally:
 *
 * 1. `subject.sampleQuestions` - inline questions on the exam definition
 *    (e.g. UPCAT) always win.
 * 2. {@link SAMPLE_QUESTIONS_BY_EXAM} - exam-specific overrides keyed by
 *    `examSlug -> subjectSlug` (certification / licensure domains, and
 *    non-English language skills like JLPT / HSK / TOPIK).
 * 3. {@link SAMPLE_QUESTIONS_BY_SUBJECT} - shared questions keyed by a
 *    normalized subject name, reused across every exam that shares an
 *    academic / aptitude / English-language subject.
 *
 * Each entry is a single, static multiple-choice question rendered with the
 * correct answer highlighted plus a short rationale.
 */

/**
 * Normalize a subject key/label for {@link SAMPLE_QUESTIONS_BY_SUBJECT}.
 */
export function normalizeSubjectKey(value: string): string {
  return value
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
}

/**
 * Shared questions keyed by normalized subject name. Covers the academic,
 * aptitude, and English-language subjects that recur across admission,
 * civil-service, uniformed-service, graduate, and language exams.
 */

export const SAMPLE_QUESTIONS_BY_SUBJECT: Record<string, ExamSampleQuestion> = {
  english: {
    question: 'Choose the option that best completes the sentence: "Each of the applicants ___ required to submit a résumé."',
    options: ['are', 'were', 'is', 'have been'],
    correctIndex: 2,
    explanation: '"Each" is singular, so it takes the singular verb "is," regardless of the plural noun "applicants" in the prepositional phrase.',
  },
  'english language': {
    question: 'Which sentence is free of grammatical error?',
    options: [
      'Neither the manager nor the staff was informed of the change.',
      'Neither the manager nor the staff were informed of the change.',
      'Neither the manager or the staff was informed of the change.',
      'Neither the manager nor the staff is informed of the change yesterday.'
    ],
    correctIndex: 0,
    explanation: 'With "neither... nor," the verb agrees with the nearer subject. "Staff" (treated as singular here) takes "was," and the past-tense context is consistent.'
  },
  'mathematics': {
    question: 'If 3x - 7 = 2x + 5, what is the value of x?',
    options: ['2', '6', '12', '-2'],
    correctIndex: 2,
    explanation: 'Subtract 2x from both sides to get x - 7 = 5, then add 7: x = 12.'
  },
  'mathematical ability': {
    question: 'What is 15% of 240?',
    options: ['124', '36', '30', '45'],
    correctIndex: 1,
    explanation: '15% = 0.15, and 0.15 × 240 = 36.'
  },
  'quantitative ability': {
    question: 'A rectangle is 8 cm long and 5 cm wide. What is its area?',
    options: ['13 cm', '26 cm²', '40 cm²', '45 cm²'],
    correctIndex: 2,
    explanation: 'Area of a rectangle = length × width = 8 × 5 = 40 cm².'
  },
  'quantitative reasoning': {
    question: 'If the ratio of boys to girls in a class is 3:2 and there are 30 students, how many are girls?',
    options: ['10', '12', '15', '18'],
    correctIndex: 1,
    explanation: 'The ratio has 3 + 2 = 5 parts; each part is 30 ÷ 5 = 6 students. Girls = 2 parts = 12.'
  },
  'numerical ability': {
    question: 'A shirt costs ₱450 after a 10% discount. What was its original price?',
    options: ['₱495', '₱500', '₱460', '₱510'],
    correctIndex: 1,
    explanation: '₱450 is 90% of the original price, so the original = 450 ÷ 0.90 = ₱500.'
  },
  'scientific ability': {
    question: 'Which process do green plants use to convert light energy into chemical energy?',
    options: ['Respiration', 'Photosynthesis', 'Transpiration', 'Fermentation'],
    correctIndex: 1,
    explanation: 'Photosynthesis converts light energy, water, and carbon dioxide into glucose and oxygen in the chloroplasts.'
  },
  science: {
    question: 'Which cell organelle is primarily responsible for producing ATP through cellular respiration?',
    options: ['Ribosome', 'Mitochondrion', 'Golgi apparatus', 'Nucleus'],
    correctIndex: 1,
    explanation: 'The mitochondrion is the site of aerobic respiration, where most of the cell’s ATP is generated.'
  },
  'reading comprehension': {
    question: 'A passage states: "Though the reform promised prosperity, its benefits reached only a fortunate few." The author’s attitude toward the reform is best described as:',
    options: ['Enthusiastic', 'Skeptical', 'Indifferent', 'Confused'],
    correctIndex: 1,
    explanation: 'The contrast word "though" and the phrase "only a fortunate few" signal doubt about the reform’s success – a skeptical tone.'
  },
  reading: {
    question: '"Coral reefs support roughly a quarter of all marine species, yet they cover less than one percent of the ocean floor." This sentence mainly emphasizes the reefs:',
    options: ['large physical size', 'disproportionate importance to biodiversity', 'distance from the shore', 'resistance to warming'],
    correctIndex: 1,
    explanation: 'The contrast between "a quarter of all marine species" and "less than one percent" highlights how important reefs are relative to their small area.'
  },
  listening: {
    question: 'You hear: "I’m afraid the 9 a.m. session is fully booked, but there are still seats at 2 p.m." What is the speaker communicating?',
    options: ['The 9 a.m. session is available.', 'Both sessions are cancelled.', 'Only the afternoon session has seats.', 'The listener must attend at 9 a.m.'],
    correctIndex: 2,
    explanation: 'The speaker says the morning session is "fully booked" but seats remain at 2 p.m., so only the afternoon session is available.'
  },
  writing: {
    question: 'Which sentence would best serve as a clear thesis statement for an academic essay?',
    options: [
      'This essay is about social media.',
      'Social media is very interesting to many people.',
      'Social media harms adolescent well-being by disrupting sleep, fueling comparison, and shortening attention spans.',
      'There are many things to say about social media.'
    ],
    correctIndex: 2,
    explanation: 'A strong thesis makes a specific, arguable claim and previews the essay’s supporting points, as option C does.'
  },
  speaking: {
    question: 'A colleague asks, "Would you mind sending me the report?" Which is the most appropriate polite response if you agree?',
    options: ['Not at all – I’ll send it right away.', 'Yes, I would mind.', 'No, I don’t send reports.', 'Maybe later, who knows.'],
    correctIndex: 0,
    explanation: '"Would you mind..." invites a polite agreement; "Not at all" signals willingness, followed by a helpful commitment to act.'
  },
  vocabulary: {
    question: 'Choose the word closest in meaning to "meticulous."',
    options: ['Careless', 'Thorough', 'Rapid', 'Reluctant'],
    correctIndex: 1,
    explanation: '"Meticulous" means showing great attention to detail – i.e., thorough and precise.'
  },
  grammar: {
    question: 'Choose the correct sentence.',
    options: ['She don’t have any questions.', 'She doesn’t has any questions.', 'She doesn’t have any questions.', 'She not have any questions.'],
    correctIndex: 2,
    explanation: 'With the third-person singular "she," the auxiliary is "doesn’t," followed by the base verb "have."'
  },
  filipino: {
    question: 'Alin sa mga sumusunod ang wastong pangunsusap?',
    options: ['Ang mga bata ay naglalaro sa parke.', 'Ang mga bata ay naglalaro sa parke bukas.', 'Ang mga bata ay naglalaro ang parke.', 'Ang bata ay naglalaro ng parke.'],
    correctIndex: 0,
    explanation: 'Tama ang "Ang mga bata ay naglalaro sa parke" – angkop ang aspektong pangkasalukuyan at ang gamit ng pang-ukol na "sa."'
  },
  'abstract reasoning': {
    question: 'Find the next number in the series: 2, 6, 12, 20, 30, ?',
    options: ['36', '40', '42', '45'],
    correctIndex: 2,
    explanation: 'The differences increase by 2 each time (4, 6, 8, 10, 12), so 30 + 12 = 42.',
  },
  'inductive reasoning': {
    question: 'Which number completes the pattern: 1, 4, 9, 16, 25, ?',
    options: ['30', '36', '35', '49'],
    correctIndex: 1,
    explanation: 'These are perfect squares (1², 2², 3², 4², 5²), so the next is 6² = 36.',
  },
  'perceptual acuity': {
    question: 'Which option is exactly the same as the sequence: R7K9Q?',
    options: ['R7K9O', 'R7K9O', 'R1K9O', 'R7X9Q'],
    correctIndex: 1,
    explanation: 'Only option B matches every character in order; the others each differ by one symbol.',
  },
  'mental ability': {
    question: 'BOOK is to READING as FORK is to:',
    options: ['Kitchen', 'Eating', 'Metal', 'Spoon'],
    correctIndex: 1,
    explanation: 'A book is a tool used for reading; a fork is a tool used for eating – the relationship is object-to-function.',
  },
  aptitude: {
    question: 'Which word does NOT belong with the others?',
    options: ['Rose', 'Tulip', 'Oak', 'Daisy'],
    correctIndex: 2,
    explanation: 'Rose, tulip, and daisy are flowers, while an oak is a tree – so "Oak" is the odd one out.',
  },
  'verbal ability': {
    question: 'Choose the word that is most nearly OPPOSITE in meaning to "abundant."',
    options: ['Plentiful', 'Scarce', 'Wealthy', 'Generous'],
    correctIndex: 1,
    explanation: '"Abundant" means existing in large quantities; its antonym is "scarce," meaning insufficient or rare.',
  },
  'verbal aptitude': {
    question: 'Select the word that best completes the analogy: HAPPY is to ELATED as SAD is to:',
    options: ['Angry', 'Content', 'Despondent', 'Calm'],
    correctIndex: 2,
    explanation: '"Elated" is an intense form of "happy"; "despondent" is an intense form of "sad" – the relationship is degree of intensity.',
  },
  'verbal reasoning': {
    question: 'TREE is to FOREST as SOLDIER is to:',
    options: ['War', 'Army', 'Weapon', 'Uniform'],
    correctIndex: 1,
    explanation: 'A tree is a single unit within a forest; a soldier is a single unit within an army – part-to-whole (group).',
  },
  'logical reasoning': {
    question: 'All roses are flowers. Some flowers fade quickly. Which conclusion MUST be true?',
    options: ['All roses fade quickly.', 'Some roses fade quickly.', 'All roses are flowers.', 'No roses are flowers.'],
    correctIndex: 2,
    explanation: 'Only "All roses are flowers" is guaranteed. The "some flowers" that fade quickly may or may not include roses, so the others aren’t certain.',
  },
  'reasoning ability': {
    question: 'If some managers are engineers and all engineers are graduates, which statement must be true?',
    options: ['All managers are graduates.', 'Some managers are graduates.', 'All graduates are managers.', 'No manager is a graduate.'],
    correctIndex: 1,
    explanation: 'The managers who are engineers must be graduates (since all engineers are), so at least "some managers are graduates" is guaranteed.',
  },
  'analytical ability': {
    question: 'A conclusion states: "We should cancel the outdoor event because it will rain." This argument most depends on which assumption?',
    options: ['The event is important.', 'It will actually rain during the event.', 'Indoor venues are available.', 'The organizers dislike rain.'],
    correctIndex: 1,
    explanation: 'The recommendation rests on the assumption that rain will in fact occur; without it, the reason for cancelling collapses.',
  },
  'analytical writing': {
    question: 'An argument concludes a new policy "works" because sales rose after it launched. Which best identifies the reasoning flaw?',
    options: ['Circular reasoning', 'Assuming correlation proves causation', 'Attacking the person', 'Appealing to authority'],
    correctIndex: 1,
    explanation: 'Sales rising after the policy doesn’t prove the policy caused it – other factors could be responsible. This is a correlation-vs-causation flaw.',
  },
  'data insights': {
    question: 'A store’s revenue grew from ₱200,000 to ₱250,000. What was the percentage increase?',
    options: ['20%', '25%', '50%', '5%'],
    correctIndex: 1,
    explanation: 'Increase = 50,000; percentage = 50,000 ÷ 200,000 = 0.25 = 25%.',
  },
  'clerical ability': {
    question: 'Arranged in correct alphabetical order for filing, which name comes FIRST?',
    options: ['Santos, Ana', 'Santos, Alan', 'Santos, Andrea', 'Santos, Alex'],
    correctIndex: 1,
    explanation: 'With the same surname, order by first name letter by letter: "Alan" precedes "Alex," "Ana," and "Andrea."',
  },
  'general information': {
    question: 'Under the 1987 Philippine Constitution, what is the term of office of a Philippine Senator?',
    options: ['3 years', '4 years', '6 years', '5 years'],
    correctIndex: 2,
    explanation: 'Senators serve a six-year term and may serve no more than two consecutive terms.',
  },
  'general knowledge': {
    question: 'Which body of water lies to the west of the Philippine archipelago?',
    options: ['Pacific Ocean', 'West Philippine Sea (South China Sea)', 'Celebes Sea', 'Sulu Sea'],
    correctIndex: 1,
    explanation: 'The West Philippine Sea (part of the South China Sea) lies to the west; the Pacific Ocean lies to the east.',
  },
  'general ability': {
    question: 'Choose the pair that best completes the analogy: PEN is to WRITE as SCISSORS is to:',
    options: ['Paper', 'Cut', 'Sharp', 'Metal'],
    correctIndex: 1,
    explanation: 'A pen is used to write; scissors are used to cut – the relationship is tool-to-function.',
  },
};
/**
 * Exam-specific overrides keyed by `examSlug -> subjectSlug`. Used for
 * certification / licensure domains and for non-English language skills.
 */
export const SAMPLE_QUESTIONS_BY_EXAM: Record<string, Record<string, ExamSampleQuestion>> = {
  // ── AWS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  'aws-saa': {
    'design-secure-architectures': {
      question: 'What is the most secure way to grant an EC2 application access to an S3 bucket?',
      options: ['Embed access keys in the application code', 'Attach an IAM role to the EC2 instance', 'Store the root credentials on the instance', 'Make the bucket public'],
      correctIndex: 1,
      explanation: 'IAM roles provide temporary, automatically rotated credentials to EC2, avoiding long-lived embedded keys.',
    },
    'design-resilient-architectures': {
      question: 'Which design provides the highest availability for a web tier?',
      options: [
        'A single large EC2 instance',
        'Instances across multiple Availability Zones behind an Elastic Load Balancer',
        'Instances in a single AZ with a bigger instance type',
        'A single instance with a scheduled backup',
      ],
      correctIndex: 1,
      explanation: 'Spreading instances across multiple AZs behind a load balancer removes single points of failure and survives an AZ outage.',
    },
    'design-high-performing-architectures': {
      question: 'Which service caches content at edge locations to reduce latency for global users?',
      options: ['Amazon CloudFront', 'Amazon EBS', 'AWS Direct Connect', 'Amazon SQS'],
      correctIndex: 0,
      explanation: 'Amazon CloudFront is a CDN that caches content at edge locations close to users, lowering latency.',
    },
    'design-cost-optimized-architectures': {
      question: 'For a fault-tolerant batch job that can be interrupted, which compute option minimizes cost?',
      options: ['On-Demand Instances', 'Spot Instances', 'Reserved Instances', 'Dedicated Hosts'],
      correctIndex: 1,
      explanation: 'Spot Instances use spare capacity at steep discounts and are ideal for interruptible, fault-tolerant workloads.',
    },
  },
  'aws-dva': {
    'development-with-aws-services': {
      question: 'Which service is best suited for running event-driven code without provisioning servers?',
      options: ['Amazon EC2', 'AWS Lambda', 'Amazon EBS', 'AWS Direct Connect'],
      correctIndex: 1,
      explanation: 'AWS Lambda runs code in response to events without managing servers, scaling automatically per request.',
    },
    security: {
      question: 'How should an application developer securely store a database password used by a Lambda function?',
      options: [
        'Hard-code it in the function',
        'Store it in AWS Secrets Manager and retrieve it at runtime',
        'Put it in an environment variable in plaintext',
        'Commit it to the code repository',
      ],
      correctIndex: 1,
      explanation: 'AWS Secrets Manager stores and rotates secrets securely; the function retrieves them at runtime via IAM permissions.',
    },
    deployment: {
      question: 'Which AWS service lets you model and provision infrastructure as code using templates?',
      options: ['AWS CloudFormation', 'Amazon CloudWatch', 'Amazon Athena', 'AWS Config'],
      correctIndex: 0,
      explanation: 'AWS CloudFormation provisions and manages AWS resources declaratively from templates (infrastructure as code).',
    },
    'troubleshooting-and-optimization': {
      question: 'Which service provides distributed tracing to analyze and debug latency across microservices?',
      options: ['AWS X-Ray', 'Amazon S3', 'AWS IAM', 'Amazon SNS'],
      correctIndex: 0,
      explanation: 'AWS X-Ray traces requests as they travel through distributed application components, helping identify bottlenecks and errors.',
    },
  },
  'aws-sysops': {
    'monitoring-logging-and-remediation': {
      question: 'Which service collects metrics and can trigger alarms and automated actions on threshold breaches?',
      options: ['Amazon CloudWatch', 'Amazon Route 53', 'AWS KMS', 'Amazon S3'],
      correctIndex: 0,
      explanation: 'Amazon CloudWatch collects metrics/logs and triggers alarms and automated remediation actions when thresholds are crossed.',
    },
    'reliability-and-business-continuity': {
      question: 'Which feature automatically replaces unhealthy EC2 instances to maintain desired capacity?',
      options: ['Auto Scaling group health checks', 'A larger instance type', 'An Elastic IP', 'A NAT gateway'],
      correctIndex: 0,
      explanation: 'Auto Scaling groups detect unhealthy instances and launch replacements to maintain the desired capacity.',
    },
    'deployment-provisioning-and-automation': {
      question: 'Which service manages a collection of AWS resources as infrastructure as code with repeatable stacks?',
      options: ['AWS CloudFormation', 'Amazon Inspector', 'Amazon QuickSight', 'AWS Shield'],
      correctIndex: 0,
      explanation: 'CloudFormation provisions repeatable, version-controlled resource stacks, supporting automated deployments.',
    },
    'security-and-compliance': {
      question: 'Which service records API calls across your AWS account for auditing and governance?',
      options: ['AWS CloudTrail', 'Amazon CloudFront', 'Amazon EFS', 'AWS Batch'],
      correctIndex: 0,
      explanation: 'AWS CloudTrail logs account activity and API calls, providing an audit trail for compliance and investigation.',
    },
    'networking-and-content-delivery': {
      question: 'Which component allows instances in a private subnet to reach the internet for updates without being publicly reachable?',
      options: ['Internet gateway', 'NAT gateway', 'VPC peering', 'Elastic IP on each instance'],
      correctIndex: 1,
      explanation: 'A NAT gateway lets private-subnet instances initiate outbound internet traffic while blocking inbound connections.',
    },
    'cost-and-performance-optimization': {
      question: 'Which tool provides recommendations to reduce cost, such as rightsizing and idle-resource detection?',
      options: ['AWS Cost Explorer / Trusted Advisor', 'Amazon Kinesis', 'AWS Glue', 'Amazon Cognito'],
      correctIndex: 0,
      explanation: 'AWS Cost Explorer and Trusted Advisor surface cost-optimization recommendations like rightsizing and removing idle resources.',
    },
  },
  'aws-sap': {
    'design-solutions-for-organizational-complexity': {
      question: 'Which service centrally manages and governs multiple AWS accounts with consolidated billing and guardrails?',
      options: ['AWS Organizations', 'Amazon EC2', 'AWS Lambda', 'Amazon SNS'],
      correctIndex: 0,
      explanation: 'AWS Organizations centralizes multi-account management, consolidated billing, and Service Control Policies (guardrails).',
    },
    'design-for-new-solutions': {
      question: 'For a decoupled, highly scalable architecture, which service best buffers messages between producers and consumers?',
      options: ['Amazon SQS', 'Amazon EBS', 'AWS Direct Connect', 'Amazon Route 53'],
      correctIndex: 0,
      explanation: 'Amazon SQS decouples components by buffering messages, allowing producers and consumers to scale independently.',
    },
    'continuous-improvement-for-existing-solutions': {
      question: 'Which service helps identify security vulnerabilities and deviations from best practices in running workloads?',
      options: ['AWS Trusted Advisor', 'Amazon S3', 'Amazon SES', 'AWS Snowball'],
      correctIndex: 0,
      explanation: 'Trusted Advisor continuously evaluates workloads against best practices for cost, performance, security, and reliability.',
    },
    'accelerate-migration-and-modernization': {
      question: 'Which service helps discover on-premises servers and plan a migration to AWS?',
      options: ['AWS Application Migration Service / Migration Hub', 'Amazon Comprehend', 'AWS Wavelength', 'Amazon Polly'],
      correctIndex: 0,
      explanation: 'AWS Migration Hub and Application Migration Service assist in discovering, planning, and executing server migrations to AWS.',
    },
  },
  'aws-ai-practitioner': {
    'fundamentals-of-ai-and-ml': {
      question: 'Which type of machine learning trains a model on labeled input-output pairs?',
      options: ['Unsupervised learning', 'Supervised learning', 'Reinforcement learning', 'Clustering'],
      correctIndex: 1,
      explanation: 'Supervised learning uses labeled data (known outputs) to train models for tasks like classification and regression.',
    },
    'fundamentals-of-generative-ai': {
      question: 'In generative AI, what is a “token”?',
      options: ['A security credential for the model', 'A unit of text (word or subword) the model processes', 'A billing unit only', 'A type of neural network layer'],
      correctIndex: 1,
      explanation: 'Large language models process text as tokens – words or subword fragments – both when reading input and generating output.',
    },
    'applications-of-foundation-models': {
      question: 'Which technique augments a model’s responses with relevant data retrieved from an external knowledge base?',
      options: ['Retrieval Augmented Generation (RAG)', 'Batch normalization', 'Dropout', 'One-hot encoding'],
      correctIndex: 0,
      explanation: 'RAG retrieves relevant documents (often via a vector database) and supplies them as context to ground the model’s output.',
    },
    'guidelines-for-responsible-ai': {
      question: 'Which AWS capability helps add safety controls that filter harmful content in generative AI applications?',
      options: ['Guardrails for Amazon Bedrock', 'Amazon Route 53', 'AWS Snowmobile', 'Amazon EBS'],
      correctIndex: 0,
      explanation: 'Guardrails for Amazon Bedrock let you define content filters and denied topics to promote safe, responsible AI outputs.',
    },
    'security-compliance-and-governance-for-ai-solutions': {
      question: 'Which service records AWS API activity to support auditing and governance of AI workloads?',
      options: ['AWS CloudTrail', 'Amazon Polly', 'Amazon Lex', 'AWS Amplify'],
      correctIndex: 0,
      explanation: 'AWS CloudTrail logs API calls across the account, providing the audit trail needed for AI governance and compliance.',
    },
  },
  'aws-ml-engineer': {
    'data-preparation-for-ml': {
      question: 'Which AWS service provides a managed feature store to share and reuse ML features?',
      options: ['Amazon SageMaker Feature Store', 'Amazon Route 53', 'AWS Shield', 'Amazon SNS'],
      correctIndex: 0,
      explanation: 'SageMaker Feature Store centrally stores, shares, and serves curated features for training and inference.',
    },
    'ml-model-development': {
      question: 'A model performs well on training data but poorly on new data. This is called:',
      options: ['Underfitting', 'Overfitting', 'Regularization', 'Normalization'],
      correctIndex: 1,
      explanation: 'Overfitting means the model memorized the training data and fails to generalize; techniques like regularization help mitigate it.',
    },
    'deployment-and-orchestration': {
      question: 'Which SageMaker inference option is best for infrequent requests where you want to avoid paying for idle endpoints?',
      options: ['Real-time endpoint', 'Serverless inference', 'Multi-AZ RDS', 'Provisioned Reserved Instances'],
      correctIndex: 1,
      explanation: 'SageMaker Serverless Inference scales to zero between requests, avoiding charges for idle capacity on intermittent workloads.',
    },
    'monitoring-security-and-mlops': {
      question: 'Which SageMaker capability detects data and model quality drift in production?',
      options: ['SageMaker Model Monitor', 'Amazon CloudFront', 'AWS Direct Connect', 'Amazon SES'],
      correctIndex: 0,
      explanation: 'SageMaker Model Monitor continuously checks deployed models for data drift and quality degradation, alerting on deviations.',
    },
  },
// --- Microsoft Azure
  'azure-az900': {
    'cloud-concepts': {
      question: 'In which cloud model does the customer manage the operating system while the provider manages the underlying hardware and virtualization?',
      options: ['SaaS', 'PaaS', 'IaaS', 'FaaS'],
      correctIndex: 2,
      explanation: 'With Infrastructure as a Service (IaaS), the provider manages hardware/virtualization while the customer manages the OS, runtime, and apps.',
    },
    'azure-architecture-and-services': {
      question: 'What is the relationship between an Azure region and Availability Zones?',
      options: [
        'A region is a single data center',
        'Availability Zones are physically separate locations within a region',
        'Zones span multiple regions',
        'A region has exactly one zone',
      ],
      correctIndex: 1,
      explanation: 'Availability Zones are physically separate data centers within an Azure region, providing high availability against data-center failures.',
    },
    'azure-management-and-governance': {
      question: 'Which Azure service enforces organizational standards and assesses compliance across resources?',
      options: ['Azure Policy', 'Azure Monitor', 'Azure DevOps', 'Azure CDN'],
      correctIndex: 0,
      explanation: 'Azure Policy defines and enforces rules (e.g. allowed regions or required tags) and reports on resource compliance.',
    },
  },
  'azure-az104': {
    'manage-identities-and-governance': {
      question: 'Which Microsoft Entra ID (Azure AD) feature requires a second form of verification at sign-in?',
      options: ['Multi-factor authentication (MFA)', 'Load balancing', 'Availability sets', 'Blob lifecycle policies'],
      correctIndex: 0,
      explanation: 'MFA requires an additional verification factor beyond a password, strengthening identity security.',
    },
    'implement-and-manage-storage': {
      question: 'Which access tier is most cost-effective for rarely accessed data that must remain available?',
      options: ['Hot tier', 'Cool/Archive tier', 'Premium tier', 'Ultra tier'],
      correctIndex: 1,
      explanation: 'Cool and Archive tiers offer lower storage cost for infrequently accessed data (with higher access cost/latency).',
    },
    'deploy-and-manage-compute-resources': {
      question: 'Which resource lets you deploy and manage identical VMs that automatically scale with demand?',
      options: ['Virtual Machine Scale Sets', 'A single VM', 'Azure Files', 'Azure Bastion'],
      correctIndex: 0,
      explanation: 'Virtual Machine Scale Sets deploy and manage a group of identical, load-balanced VMs that scale automatically.',
    },
    'configure-and-manage-virtual-networking': {
      question: 'Which resource filters inbound and outbound traffic to Azure subnets and network interfaces?',
      options: ['Network Security Group (NSG)', 'Availability Zone', 'Resource Group', 'Managed Disk'],
      correctIndex: 0,
      explanation: 'A Network Security Group contains rules that allow or deny traffic to/from subnets and NICs.',
    },
    'monitor-and-maintain-azure-resources': {
      question: 'Which service collects and analyzes telemetry to alert on the health and performance of Azure resources?',
      options: ['Azure Monitor', 'Azure Policy', 'Azure Blueprints', 'Azure Front Door'],
      correctIndex: 0,
      explanation: 'Azure Monitor collects metrics and logs and can raise alerts on resource health and performance.',
    },
  },
  'azure-ai900': {
    'ai-workloads-and-considerations': {
      question: 'Which is a core principle of Microsoft’s Responsible AI framework?',
      options: ['Maximizing model size', 'Fairness', 'Fastest possible inference', 'Lowest cost only'],
      correctIndex: 1,
      explanation: 'Fairness is one of Microsoft’s Responsible AI principles, alongside reliability & safety, privacy & security, inclusiveness, transparency, and accountability.',
    },
    'machine-learning-fundamentals': {
      question: 'Predicting a house price from its size and location is an example of which ML task?',
      options: ['Classification', 'Regression', 'Clustering', 'Anomaly detection'],
      correctIndex: 1,
      explanation: 'Regression predicts a continuous numeric value (like price); classification predicts discrete categories.',
    },
    'computer-vision-and-nlp': {
      question: 'Extracting printed or handwritten text from an image is known as:',
      options: ['Optical Character Recognition (OCR)', 'Sentiment analysis', 'Tokenization', 'Clustering'],
      correctIndex: 0,
      explanation: 'OCR detects and extracts text from images and documents – a computer-vision capability in Azure AI Vision.',
    },
    'generative-ai-workloads': {
      question: 'Which Azure service provides access to large language models such as GPT for generative AI apps?',
      options: ['Azure OpenAI Service', 'Azure Blob Storage', 'Azure DNS', 'Azure Bastion'],
      correctIndex: 0,
      explanation: 'Azure OpenAI Service provides managed access to models like GPT for text generation, summarization, and chat.',
    },
  },
  'azure-ai102': {
    'plan-and-manage-an-azure-ai-solution': {
      question: 'Which single resource lets you access multiple Azure AI services with one key and endpoint?',
      options: ['Azure AI services (multi-service) resource', 'A storage account', 'A virtual network', 'An availability set'],
      correctIndex: 0,
      explanation: 'A multi-service Azure AI services resource exposes several AI capabilities behind one key and endpoint, simplifying management.',
    },
    'generative-ai-and-agentic-solutions': {
      question: 'To ground an LLM’s answers in your own documents, you would implement:',
      options: ['Retrieval-augmented generation (RAG)', 'Batch normalization', 'A load balancer', 'A CDN'],
      correctIndex: 0,
      explanation: 'RAG retrieves relevant content (e.g. via Azure AI Search) and passes it as context so the model answers from your data.',
    },
    'computer-vision-solutions': {
      question: 'Which Azure service lets you train a model to recognize your own custom object categories in images?',
      options: ['Custom Vision', 'Azure Monitor', 'Azure Policy', 'Azure Firewall'],
      correctIndex: 0,
      explanation: 'Custom Vision lets you train and deploy image classification and object-detection models on your own labeled images.',
    },
    'natural-language-and-knowledge-mining': {
      question: 'Which service creates a searchable index over your content and powers knowledge-mining and RAG scenarios?',
      options: ['Azure AI Search', 'Azure Bastion', 'Azure DNS', 'Azure Load Balancer'],
      correctIndex: 0,
      explanation: 'Azure AI Search indexes content and provides retrieval (including vector search) for knowledge mining and RAG.',
    },
  },
// — Google Cloud
  'gcp-digital-leader': {
    'digital-transformation-with-google-cloud': {
      question: 'Which best describes "digital transformation" in a cloud context?',
      options: [
        'Buying more physical servers',
        'Using cloud technology to change how a business operates and delivers value',
        'Disabling all on-premises systems overnight',
        'Only migrating email to the cloud',
      ],
      correctIndex: 1,
      explanation: 'Digital transformation uses cloud capabilities (data, AI, scalability) to reshape business processes and customer value – not just relocate servers.',
    },
    'google-cloud-products-and-services': {
      question: 'Which Google Cloud service is a fully managed, serverless data warehouse for analytics?',
      options: ['BigQuery', 'Compute Engine', 'Cloud VPN', 'Persistent Disk'],
      correctIndex: 0,
      explanation: 'BigQuery is a serverless, highly scalable data warehouse for fast SQL analytics over large datasets.',
    },
    'data-and-ai-in-the-cloud': {
      question: 'Which Google Cloud platform is used to build, train, and deploy machine learning models?',
      options: ['Vertex AI', 'Cloud CDN', 'Cloud DNS', 'Cloud NAT'],
      correctIndex: 0,
      explanation: 'Vertex AI is Google Cloud’s unified platform for building, training, and deploying ML and generative-AI models.',
    },
    'infrastructure-and-application-modernization': {
      question: 'Which service runs containerized applications using managed Kubernetes on Google Cloud?',
      options: ['Google Kubernetes Engine (GKE)', 'Cloud SQL', 'Cloud Storage', 'Cloud DNS'],
      correctIndex: 0,
      explanation: 'GKE is Google Cloud’s managed Kubernetes service for deploying and scaling containerized apps.',
    },
    'security-and-operations': {
      question: 'Which Google Cloud service manages who can do what on which resources?',
      options: ['Identity and Access Management (IAM)', 'Cloud CDN', 'Cloud Load Balancing', 'Cloud Scheduler'],
      correctIndex: 0,
      explanation: 'IAM controls access by granting roles (permissions) to identities on specific resources.',
    },
  },
  'gcp-ace': {
    'setting-up-a-cloud-environment': {
      question: 'What is the correct hierarchy for organizing Google Cloud resources?',
      options: ['Project → Folder → Organization', 'Organization → Folder → Project → Resources', 'Resources → Project → Billing', 'Billing → Region → Zone'],
      correctIndex: 1,
      explanation: 'Google Cloud’s hierarchy is Organization → Folders → Projects → Resources, enabling structured policy inheritance.',
    },
    'planning-and-configuring-a-solution': {
      question: 'Which tool estimates the monthly cost of a proposed Google Cloud architecture before deployment?',
      options: ['Google Cloud Pricing Calculator', 'Cloud Shell', 'Cloud DNS', 'Cloud NAT'],
      correctIndex: 0,
      explanation: 'The Pricing Calculator estimates costs for a configuration so you can plan and budget before provisioning.',
    },
    'deploying-and-implementing-a-solution': {
      question: 'Which command-line tool is used to manage most Google Cloud resources?',
      options: ['gcloud', 'kubeadm', 'terraform destroy', 'aws cli'],
      correctIndex: 0,
      explanation: 'The `gcloud` CLI is the primary command-line tool for creating and managing Google Cloud resources.',
    },
    'ensuring-successful-operation': {
      question: 'Which suite provides monitoring, logging, and alerting for Google Cloud workloads?',
      options: ['Cloud Operations (formerly Stackdriver)', 'Cloud CDN', 'Cloud Armor', 'Cloud VPN'],
      correctIndex: 0,
      explanation: 'Cloud Operations (Cloud Monitoring and Cloud Logging) provides observability and alerting for GCP resources.',
    },
    'configuring-access-and-security': {
      question: 'What is the recommended identity for granting a Compute Engine VM access to Google Cloud APIs?',
      options: ['A user’s personal password', 'A service account', 'The organization admin account', 'A public API key'],
      correctIndex: 1,
      explanation: 'Service accounts provide identities for workloads (like VMs) to authenticate to Google Cloud APIs securely.',
    },
  },
  'gcp-architect': {
    'designing-and-planning-solutions': {
      question: 'For a globally distributed web app needing a single anycast IP and low latency, which is most appropriate?',
      options: ['Global external HTTP(S) Load Balancer', 'A single zonal VM', 'Local persistent disk', 'Cloud DNS only'],
      correctIndex: 0,
      explanation: 'Google Cloud’s global HTTP(S) Load Balancer uses a single anycast IP and routes users to the nearest healthy backend.',
    },
    'managing-and-provisioning-infrastructure': {
      question: 'Which approach provisions Google Cloud infrastructure declaratively as code?',
      options: ['Terraform / Infrastructure Manager', 'Manual console clicks only', 'SSH scripts on each VM', 'Editing DNS records'],
      correctIndex: 0,
      explanation: 'Infrastructure as code (e.g. Terraform or Infrastructure Manager) provisions resources declaratively and repeatably.',
    },
    'security-and-compliance': {
      question: 'Which principle should guide IAM role assignment in a well-architected solution?',
      options: ['Grant Owner to everyone', 'Least privilege', 'Use only primitive roles', 'Share one service account key widely'],
      correctIndex: 1,
      explanation: 'Least privilege grants only the permissions needed for a task, reducing the blast radius of compromised identities.',
    },
    'analyzing-and-optimizing-processes': {
      question: 'Which practice helps continuously reduce cost for a production workload?',
      options: [
        'Rightsizing resources and using committed-use discounts',
        'Always provisioning the largest machine types',
        'Disabling monitoring',
        'Running everything on-demand at peak size',
      ],
      correctIndex: 0,
      explanation: 'Rightsizing and committed-use discounts align capacity and pricing with actual demand, optimizing cost.',
    },
  },
  'gcps-data-engineer': {
    'designing-data-processing-systems': {
      question: 'Which service is designed for serverless, real-time and batch stream data processing on Google Cloud?',
      options: ['Dataflow', 'Cloud DNS', 'Cloud CDN', 'Persistent Disk'],
      correctIndex: 0,
      explanation: 'Dataflow (Apache Beam) is a managed service for unified batch and streaming data pipelines.',
    },
    'ingesting-and-processing-data': {
      question: 'Which service ingests high-volume streaming events for decoupled, asynchronous processing?',
      options: ['Pub/Sub', 'Cloud SQL', 'Cloud DNS', 'Filestore'],
      correctIndex: 0,
      explanation: 'Pub/Sub is a scalable messaging service that ingests and delivers streaming events between decoupled systems.',
    },
    'storing-and-modeling-data': {
      question: 'Which store is best for a globally distributed, strongly consistent relational database?',
      options: ['Cloud Spanner', 'Local SSD', 'Cloud CDN', 'Cloud DNS'],
      correctIndex: 0,
      explanation: 'Cloud Spanner offers horizontally scalable, strongly consistent, globally distributed relational storage.',
    },
    'machine-learning-and-reliability': {
      question: 'Which lets you build and run ML models directly with SQL inside the data warehouse?',
      options: ['BigQuery ML', 'Cloud VPN', 'Cloud NAT', 'Cloud Armor'],
      correctIndex: 0,
      explanation: 'BigQuery ML lets you create and execute machine-learning models using standard SQL within BigQuery.',
    },
  },
  'gcps-security-engineer': {
    'configuring-access-and-identity': {
      question: 'Which feature adds context-aware conditions (device, IP) to access decisions in Google Cloud?',
      options: ['IAM Conditions / Access Context Manager', 'Cloud CDN', 'Cloud DNS', 'Cloud NAT'],
      correctIndex: 0,
      explanation: 'IAM Conditions and Access Context Manager enforce context-aware access based on attributes like device and IP.',
    },
    'securing-networks-and-data': {
      question: 'Which service protects applications from DDoS and common web attacks at the edge?',
      options: ['Cloud Armor', 'Cloud DNS', 'Filestore', 'Cloud Scheduler'],
      correctIndex: 0,
      explanation: 'Cloud Armor provides DDoS protection and WAF rules to defend applications behind Google’s load balancers.',
    },
    'ensuring-compliance': {
      question: 'Which service centrally manages encryption keys for Google Cloud data?',
      options: ['Cloud Key Management Service (KMS)', 'Cloud CDN', 'Cloud DNS', 'Cloud Run'],
      correctIndex: 0,
      explanation: 'Cloud KMS creates, manages, and controls cryptographic keys used to protect data across Google Cloud.',
    },
    'managing-operations-and-incidents': {
      question: 'Which platform aggregates security findings and posture across Google Cloud?',
      options: ['Security Command Center', 'Cloud CDN', 'Cloud DNS', 'Cloud Scheduler'],
      correctIndex: 0,
      explanation: 'Security Command Center centralizes vulnerability, threat, and misconfiguration findings for GCP environments.',
    },
  },
  'gcps-ml-engineer': {
    'ml-problem-framing': {
      question: 'When framing an ML problem, what should you define first?',
      options: ['The largest possible neural network', 'The business objective and measurable success metric', 'The cloud region', 'The color scheme of dashboards'],
      correctIndex: 1,
      explanation: 'Effective ML starts by framing the business objective and a measurable success metric before selecting models or infrastructure.',
    },
    'ml-solution-architecture': {
      question: 'Which Google Cloud platform unifies training, tuning, and deploying ML models?',
      options: ['Vertex AI', 'Cloud DNS', 'Cloud CDN', 'Cloud NAT'],
      correctIndex: 0,
      explanation: 'Vertex AI provides an end-to-end managed platform for building, training, and serving ML models.',
    },
    'data-and-model-pipelines': {
      question: 'Which service orchestrates repeatable, automated ML workflows on Vertex AI?',
      options: ['Vertex AI Pipelines', 'Cloud DNS', 'Cloud Armor', 'Cloud VPN'],
      correctIndex: 0,
      explanation: 'Vertex AI Pipelines orchestrate and automate ML workflows for reproducible training and deployment.',
    },
    'model-deployment-and-serving': {
      question: 'Which resource serves online predictions from a trained model with autoscaling?',
      options: ['A Vertex AI endpoint', 'A Cloud DNS zone', 'A persistent disk', 'A firewall rule'],
      correctIndex: 0,
      explanation: 'Deploying a model to a Vertex AI endpoint provides scalable online (real-time) prediction serving.',
    },
    'monitoring-and-responsible-ai': {
      question: 'Which capability detects when incoming prediction data drifts from training data?',
      options: ['Vertex AI Model Monitoring', 'Cloud CDN', 'Cloud NAT', 'Cloud DNS'],
      correctIndex: 0,
      explanation: 'Vertex AI Model Monitoring detects training-serving skew and data drift, alerting when inputs deviate.',
    },
  },
// --- CompTIA & Cisco
  'comptia-aplus': {
    hardware: {
      question: 'Which component temporarily stores data for the CPU to access quickly while programs are running?',
      options: ['Hard disk drive', 'RAM', 'Power supply', 'GPU'],
      correctIndex: 1,
      explanation: 'RAM (random-access memory) is fast, volatile storage the CPU uses for active programs and data; it clears on power-off.',
    },
    'operating-systems': {
      question: 'Which Windows tool displays running processes and lets you end unresponsive applications?',
      options: ['Task Manager', 'Disk Cleanup', 'Device Manager', 'Event Viewer'],
      correctIndex: 0,
      explanation: 'Task Manager shows running processes, resource usage, and lets you end tasks that are not responding.',
    },
    networking: {
      question: 'Which port does HTTPS use by default?',
      options: ['80', '21', '443', '25'],
      correctIndex: 2,
      explanation: 'HTTPS uses TCP port 443; port 80 is HTTP, 21 is FTP, and 25 is SMTP.',
    },
    security: {
      question: 'Which authentication approach requires two different factors, such as a password plus a phone code?',
      options: ['Single sign-on', 'Multi-factor authentication', 'A stronger password', 'A firewall rule'],
      correctIndex: 1,
      explanation: 'Multi-factor authentication combines factors from different categories (something you know, have, or are), improving security.',
    },
    'software-troubleshooting': {
      question: 'A user reports frequent pop-ups and a slow browser after installing free software. What is the most likely cause?',
      options: ['Faulty RAM', 'Adware/malware infection', 'A dead CMOS battery', 'A broken monitor'],
      correctIndex: 1,
      explanation: 'Frequent pop-ups and browser slowdowns after installing free software commonly indicate adware or malware.',
    },
    'mobile-devices': {
      question: 'Which feature lets you erase a lost smartphone’s data over the internet?',
      options: ['Airplane mode', 'Remote wipe', 'Bluetooth pairing', 'NFC'],
      correctIndex: 1,
      explanation: 'Remote wipe remotely deletes data on a lost or stolen device to protect sensitive information.',
    },
  },
  'comptia-network': {
    'networking-concepts': {
      question: 'Which OSI layer is responsible for logical addressing and routing between networks?',
      options: ['Layer 2 - Data Link', 'Layer 3 - Network', 'Layer 4 - Transport', 'Layer 7 - Application'],
      correctIndex: 1,
      explanation: 'Layer 3 (Network) handles logical addressing (IP) and routing packets between different networks.',
    },
    'network-implementation': {
      question: 'Which device forwards traffic between VLANs and makes routing decisions using IP addresses?',
      options: ['Unmanaged switch', 'Router (or Layer 3 switch)', 'Hub', 'Media converter'],
      correctIndex: 1,
      explanation: 'A router (or Layer 3 switch) routes between VLANs/networks using IP addresses; a hub simply repeats signals.',
    },
    'network-operations': {
      question: 'Which protocol automatically assigns IP addresses to hosts on a network?',
      options: ['DNS', 'DHCP', 'SNMP', 'NTP'],
      correctIndex: 1,
      explanation: 'DHCP (Dynamic Host Configuration Protocol) automatically leases IP addresses and configuration to hosts.',
    },
    'network-security': {
      question: 'Which practice best limits the impact of a compromised device on a flat network?',
      options: ['Network segmentation (VLANs)', 'Using longer cables', 'Disabling logging', 'Adding more switches'],
      correctIndex: 0,
      explanation: 'Segmenting the network (e.g. VLANs and subnets) contains breaches and limits lateral movement.',
    },
    'network-troubleshooting': {
      question: 'Which command tests reachability and round-trip time to a host?',
      options: ['ping', 'format', 'chmod', 'regedit'],
      correctIndex: 0,
      explanation: 'ping sends ICMP echo requests to test connectivity and measure round-trip latency to a host.',
    },
  },
  'comptia-security': {
    'general-security-concepts': {
      question: 'Which triad represents the core goals of information security?',
      options: ['Confidentiality, Integrity, Availability', 'Authentication, Authorization, Accounting', 'People, Process, Technology', 'Detect, Respond, Recover'],
      correctIndex: 0,
      explanation: 'The CIA triad – Confidentiality, Integrity, and Availability – defines the fundamental objectives of security.',
    },
    'threats-vulnerabilities-and-mitigations': {
      question: 'An attacker tricks a user into revealing credentials via a fake login email. This is:',
      options: ['Phishing', 'Brute force', 'SQL injection', 'DDoS'],
      correctIndex: 0,
      explanation: 'Phishing uses deceptive messages to trick users into revealing credentials or sensitive information.',
    },
    'security-architecture': {
      question: 'Which model assumes no implicit trust and verifies every request regardless of network location?',
      options: ['Zero Trust', 'Perimeter-only security', 'Open access', 'Flat network'],
      correctIndex: 0,
      explanation: 'Zero Trust continuously verifies every user and device, never trusting solely based on network location.',
    },
    'security-operations': {
      question: 'Which system aggregates and correlates logs to detect and alert on security incidents?',
      options: ['SIEM', 'DHCP', 'NTP', 'CDN'],
      correctIndex: 0,
      explanation: 'A SIEM (Security Information and Event Management) collects and correlates log data to detect and alert on threats.',
    },
    'security-program-management-and-oversight': {
      question: 'Which document defines acceptable use of company IT resources by employees?',
      options: ['Acceptable Use Policy (AUP)', 'Network diagram', 'Firewall log', 'Change ticket'],
      correctIndex: 0,
      explanation: 'An Acceptable Use Policy sets rules for how employees may use organizational IT resources.',
    },
  },
  'cisco-ccna': {
    'network-fundamentals': {
      question: 'How many usable host addresses are in a /24 IPv4 subnet?',
      options: ['254', '256', '255', '128'],
      correctIndex: 0,
      explanation: 'A /24 has 256 addresses; subtracting the network and broadcast addresses leaves 254 usable hosts.',
    },
    'network-access': {
      question: 'What is the primary purpose of a VLAN on a switch?',
      options: [
        'To increase cable length',
        'To logically segment a switch into separate broadcast domains',
        'To route between the internet and LAN',
        'To assign IP addresses automatically'
      ],
      correctIndex: 1,
      explanation: 'A VLAN logically separates a switch into multiple broadcast domains, improving segmentation and security.',
    },
    'ip-connectivity': {
      question: 'In a routing table, which route is preferred when multiple routes to a destination exist?',
      options: ['The route with the highest metric', 'The route with the longest (most specific) prefix match', 'The oldest route', 'The route with the largest subnet'],
      correctIndex: 1,
      explanation: 'Routers select the longest prefix match – the most specific route to the destination – first.',
    },
    'ip-services': {
      question: 'Which service translates private internal IP addresses to a public address for internet access?',
      options: ['NAT', 'DNS', 'NTP', 'SNMP'],
      correctIndex: 0,
      explanation: 'NAT (Network Address Translation) maps private addresses to public ones so internal hosts can reach the internet.',
    },
    'security-fundamentals': {
      question: 'Which feature restricts which MAC addresses can connect to a specific switch port?',
      options: ['Port security', 'Spanning Tree', 'DHCP', 'OSPF'],
      correctIndex: 0,
      explanation: 'Port security limits and controls the MAC addresses permitted on a switch port, mitigating unauthorized access.',
    },
    'automation-and-programmability': {
      question: 'Which data format is commonly used by REST APIs to exchange structured data with network devices?',
      options: ['JSON', 'PDF', 'MP3', 'JPEG'],
      correctIndex: 0,
      explanation: 'JSON is a lightweight, human-readable format widely used by REST APIs, including network automation interfaces.',
    },
  },
// --- Oracle, OCI, IBM, NVIDIA, Databricks ------------
  'oci-foundations': {
    'cloud-concepts': {
      question: 'In OCI, what is a “region”?',
      options: ['A single server rack', 'A localized geographic area containing one or more availability domains', 'A billing account', 'A type of database'],
      correctIndex: 1,
      explanation: 'An OCI region is a geographic area that contains one or more availability domains (isolated data centers).',
    },
    'oci-core-services': {
      question: 'Which OCI service provides scalable object storage for unstructured data?',
      options: ['OCI Object Storage', 'OCI Compute', 'OCI VCN', 'OCI Autonomous Database'],
      correctIndex: 0,
      explanation: 'OCI Object Storage stores unstructured data (files, backups, media) with high durability and scalability.',
    },
    'security-and-governance': {
      question: 'Which OCI service manages users, groups, and policies that control resource access?',
      options: ['Identity and Access Management (IAM)', 'Object Storage', 'Load Balancer', 'DNS'],
      correctIndex: 0,
      explanation: 'OCI IAM controls access via users, groups, compartments, and policies.',
    },
    'pricing-billing-and-support': {
      question: 'Which OCI concept helps organize and isolate resources for billing and access control?',
      options: ['Compartments', 'Buckets', 'Shapes', 'Regions'],
      correctIndex: 0,
      explanation: 'Compartments logically group and isolate OCI resources, aiding access control and cost tracking.',
    },
  },
  'oci-architect': {
    'networking-and-connectivity': {
      question: 'Which OCI resource is the fundamental private network you define for your cloud resources?',
      options: ['Virtual Cloud Network (VCN)', 'Object Storage bucket', 'Compartment', 'Shape'],
      correctIndex: 0,
      explanation: 'A VCN is a customizable, private network in OCI where you launch and connect resources.',
    },
    'compute-and-storage': {
      question: 'In OCI, what does a compute instance’s “shape” define?',
      options: ['Its CPU, memory, and other resource configuration', 'Its geographic region', 'Its IAM policy', 'Its DNS name'],
      correctIndex: 0,
      explanation: 'A shape specifies the number of OCpus, memory, and other resources allocated to a compute instance.',
    },
    'identity-and-security': {
      question: 'Which OCI feature encrypts data and manages the encryption keys?',
      options: ['OCI Vault (Key Management)', 'OCI DNS', 'OCI Load Balancer', 'OCI Streaming'],
      correctIndex: 0,
      explanation: 'OCI Vault manages encryption keys and secrets used to protect data.',
    },
    'databases-and-observability': {
      question: 'Which OCI database self-manages patching, tuning, and scaling with minimal admin effort?',
      options: ['Autonomous Database', 'A self-hosted VM database', 'Object Storage', 'A load balancer'],
      correctIndex: 0,
      explanation: 'OCI Autonomous Database automates patching, tuning, backups, and scaling using machine learning.',
    },
  },
  'oracle-sql': {
    'retrieving-and-restricting-data': {
      question: 'Which SQL clause filters rows returned by a query?',
      options: ['ORDER BY', 'WHERE', 'GROUP BY', 'HAVING'],
      correctIndex: 1,
      explanation: 'The WHERE clause restricts which rows are returned based on a condition; HAVING filters grouped results.',
    },
    'single-row-and-group-functions': {
      question: 'Which function returns the number of rows in a group?',
      options: ['SUM()', 'COUNT()', 'UPPER()', 'LENGTH()'],
      correctIndex: 1,
      explanation: 'COUNT() is an aggregate (group) function that returns the number of rows; UPPER and LENGTH are single-row functions.',
    },
    'joins-and-subqueries': {
      question: 'Which join returns only rows with matching values in both tables?',
      options: ['LEFT OUTER JOIN', 'INNER JOIN', 'FULL OUTER JOIN', 'CROSS JOIN'],
      correctIndex: 1,
      explanation: 'An INNER JOIN returns only rows where the join condition matches in both tables.',
    },
    'ddl-dml-and-data-dictionary': {
      question: 'Which statement is a DDL (Data Definition Language) command?',
      options: ['INSERT', 'UPDATE', 'CREATE TABLE', 'SELECT'],
      correctIndex: 2,
      explanation: 'CREATE TABLE defines schema and is DDL; INSERT/UPDATE are DML and SELECT is a query.',
    },
  },
  'oracle-java': {
    'java-language-fundamentals': {
      question: 'Which is the correct way to declare an integer variable in Java?',
      options: ['int count = 10;', 'integer count = 10;', 'int count := 10;', 'var int count = 10;'],
      correctIndex: 0,
      explanation: "'int count = 10;' is the correct primitive declaration; `integer` is not a valid primitive type in Java.",
    },
    'object-oriented-programming': {
      question: 'Which OOP principle allows a subclass to provide its own implementation of a method defined in its superclass?',
      options: ['Encapsulation', 'Overriding (polymorphism)', 'Abstraction', 'Composition'],
      correctIndex: 1,
      explanation: 'Method overriding lets a subclass redefine a superclass method, enabling runtime polymorphism.',
    },
    'collections-streams-and-generics': {
      question: 'Which collection guarantees unique elements with no duplicates?',
      options: ['ArrayList', 'LinkedList', 'HashSet', 'Vector'],
      correctIndex: 2,
      explanation: 'A HashSet stores only unique elements; List types like ArrayList allow duplicates.',
    },
    'concurrency-and-modules': {
      question: 'Which keyword ensures that only one thread executes a block or method at a time?',
      options: ['volatile', 'synchronized', 'transient', 'static'],
      correctIndex: 1,
      explanation: 'synchronized provides mutual exclusion so only one thread runs the guarded code at a time.',
    },
  },
  'ibm-cloud-advocate': {
    'cloud-concepts-and-benefits': {
      question: 'Which is a key benefit of cloud computing’s elasticity?',
      options: [
        'Fixed capacity regardless of demand',
        'Automatically scaling resources up or down with demand',
        'Requiring manual hardware purchases',
        'Eliminating all security responsibilities',
      ],
      correctIndex: 1,
      explanation: 'Elasticity lets resources scale automatically with demand, so you pay for what you use.',
    },
    'ibm-cloud-platform-and-services': {
      question: 'Which deployment model combines on-premises infrastructure with public cloud services?',
      options: ['Public cloud', 'Private cloud', 'Hybrid cloud', 'Community cloud'],
      correctIndex: 2,
      explanation: 'A hybrid cloud integrates on-premises (private) infrastructure with public cloud for flexibility and portability.',
    },
    'security-and-compliance': {
      question: 'Which practice best protects data as it travels across networks?',
      options: ['Encryption in transit (TLS)', 'Disabling firewalls', 'Public buckets', 'Shared admin passwords'],
      correctIndex: 0,
      explanation: 'Encrypting data in transit (e.g. with TLS) protects it from interception as it moves across networks.',
    },
    'support-pricing-and-slas': {
      question: 'What does a Service Level Agreement (SLA) typically define?',
      options: ['The programming language used', 'Committed availability and performance targets', 'The office location', 'The number of employees'],
      correctIndex: 1,
      explanation: 'An SLA specifies measurable commitments such as uptime/availability and performance targets.',
    },
  },
  'ibm-data-science': {
    'data-science-methodology': {
      question: 'In the data-science methodology, which stage comes immediately after business understanding?',
      options: ['Model deployment', 'Analytic/data understanding', 'Feedback', 'Reporting only'],
      correctIndex: 2,
      explanation: 'After understanding the business problem, you move to the analytic/data understanding stage to determine data needs.',
    },
    'python-and-databases-for-data-science': {
      question: 'Which Python library is most commonly used for tabular data manipulation?',
      options: ['pandas', 'requests', 'flask', 'pygame'],
      correctIndex: 0,
      explanation: 'pandas provides DataFrames for loading, cleaning, and manipulating tabular data.',
    },
    'data-analysis-and-visualization': {
      question: 'Which chart is most appropriate for showing the relationship between two continuous variables?',
      options: ['Pie chart', 'Scatter plot', 'Bar chart of categories', 'Word cloud'],
      correctIndex: 2,
      explanation: 'A scatter plot displays the relationship (correlation, trend) between two continuous variables.',
    },
    'machine-learning': {
      question: 'Grouping customers into segments without predefined labels is an example of:',
      options: ['Supervised classification', 'Unsupervised clustering', 'Regression', 'Reinforcement learning'],
      correctIndex: 2,
      explanation: 'Clustering (e.g. k-means) groups similar records without labeled outcomes – an unsupervised task.',
    },
  },
  'ibm-ai-engineering': {
    'machine-learning-with-python': {
      question: 'Which library provides ready-to-use classical ML algorithms in Python?',
      options: ['scikit-learn', 'matplotlib', 'beautifulsoup', 'sqlite3'],
      correctIndex: 0,
      explanation: 'scikit-learn offers implementations of classification, regression, and clustering algorithms.',
    },
    'deep-learning-and-neural-networks': {
      question: 'What is the role of an activation function in a neural network?',
      options: ['To store the training data', 'To introduce non-linearity so the network can learn complex patterns', 'To compress the model file', 'To label the dataset'],
      correctIndex: 1,
      explanation: 'Activation functions (e.g. ReLU) add non-linearity, letting networks approximate complex functions.',
    },
    'deep-learning-frameworks': {
      question: 'Which is a widely used deep-learning framework?',
      options: ['PyTorch', 'pandas', 'NumPy', 'Requests'],
      correctIndex: 0,
      explanation: 'PyTorch (like TensorFlow/Keras) is a deep-learning framework for building and training neural networks.',
    },
    'model-deployment': {
      question: 'What is a common way to serve a trained model to applications?',
      options: ['Expose it behind a REST API endpoint', 'Email the model file to users', 'Print the weights to the console', 'Store it only in memory and discard it'],
      correctIndex: 0,
      explanation: 'Models are commonly deployed behind REST API endpoints so applications can request predictions.',
    },
  },
  'nvidia-genai-llm': {
    'machine-learning-and-nlp-fundamentals': {
      question: 'In NLP, what does "tokenization" refer to?',
      options: ['Encrypting text', 'Splitting text into smaller units like words or subwords', 'Translating text to another language', 'Compressing a model'],
      correctIndex: 1,
      explanation: 'Tokenization breaks text into tokens (words or subwords) that a model can process numerically.',
    },
    'large-language-models': {
      question: 'Which neural architecture underlies modern large language models?',
      options: ['Transformer', 'Decision tree', 'K-means', 'Naive Bayes'],
      correctIndex: 0,
      explanation: 'The Transformer architecture, based on self-attention, underlies modern LLMs like GPT.',
    },
    'prompt-engineering-and-rag': {
      question: 'Providing a few worked examples inside the prompt to guide the model is called:',
      options: ['Zero-shot prompting', 'Few-shot prompting', 'Fine-tuning', 'Pretraining'],
      correctIndex: 1,
      explanation: 'Few-shot prompting includes example input/output pairs in the prompt to steer the model’s behavior.',
    },
    'experimentation-and-deployment': {
      question: 'Which decoding parameter increases the randomness/creativity of an LLM’s output?',
      options: ['Temperature', 'Batch size', 'Learning rate', 'Dropout'],
      correctIndex: 0,
      explanation: 'A higher temperature makes token sampling more random (creative); a lower temperature makes output more deterministic.',
    },
  },
  'databricks-genai': {
    'designing-generative-ai-applications': {
      question: 'Which pattern grounds an LLM in enterprise data without retraining the model?',
      options: ['Retrieval-augmented generation (RAG)', 'Full pretraining', 'Random sampling', 'Data deletion'],
      correctIndex: 0,
      explanation: 'RAG retrieves relevant enterprise documents at query time and feeds them to the LLM as context – no retraining needed.',
    },
    'data-preparation-and-retrieval': {
      question: 'Before embedding documents for retrieval, large texts are typically:',
      options: ['Deleted', 'Split into smaller chunks', 'Converted to images', 'Encrypted permanently'],
      correctIndex: 1,
      explanation: 'Documents are chunked into smaller passages so each chunk can be embedded and retrieved precisely.',
    },
    'building-rag-applications': {
      question: 'What does a vector database store to enable semantic retrieval?',
      options: ['Embeddings (numeric vectors) of content', 'Raw video files', 'Firewall rules', 'DNS records'],
      correctIndex: 0,
      explanation: 'Vector databases store embeddings so semantically similar content can be found via nearest-neighbor search.',
    },
    'deployment-and-governance': {
      question: 'Which Databricks feature governs access and lineage across data and AI assets?',
      options: ['Unity Catalog', 'A CSV file', 'A cron job', 'A firewall'],
      correctIndex: 0,
      explanation: 'Unity Catalog centralizes governance, access control, and lineage for data and AI assets on Databricks.',
    },
    'evaluation-and-monitoring': {
      question: 'Why is evaluation important for a deployed generative-AI application?',
      options: ['To detect quality issues like hallucinations and drift over time', 'To make the model larger', 'To delete the training data', 'To disable logging'],
      correctIndex: 0,
      explanation: 'Ongoing evaluation and monitoring catch quality regressions, hallucinations, and drift in production.',
    },
  },
  'hashicorp-terraform': {
    'iac-concepts-and-terraform-workflow': {
      question: 'Which sequence reflects the core Terraform workflow?',
      options: ['apply → init → plan', 'init → plan → apply', 'plan → destroy → init', 'apply → destroy → plan'],
      correctIndex: 1,
      explanation: 'The standard Terraform workflow is `init` (initialize), `plan` (preview changes), then `apply` (make changes).',
    },
    'terraform-configuration-and-state': {
      question: 'What is the purpose of the Terraform state file?',
      options: [
        'To store your cloud passwords',
        'To map real-world resources to your configuration and track metadata',
        'To compile the provider binary',
        'To render documentation'
      ],
      correctIndex: 1,
      explanation: 'Terraform state maps configuration to real resources and tracks metadata so Terraform knows what to change.',
    },
    'modules-and-providers': {
      question: 'What is a Terraform provider?',
      options: ['A reusable group of resources', 'A plugin that lets Terraform manage a specific platform\'s APIs (e.g. AWS)', 'A state backend', 'A variable type'],
      correctIndex: 1,
      explanation: 'A provider is a plugin that Terraform uses to interact with a platform\'s API (AWS, Azure, GCP, etc.).',
    },
    'terraform-cloud-and-workflows': {
      question: 'Which benefit does remote state in Terraform Cloud provide for teams?',
      options: ['Shared, locked state to prevent concurrent conflicting changes', 'Faster CPUs', 'Free cloud compute', 'Automatic code formatting only'],
      correctIndex: 0,
      explanation: 'Remote state with locking lets teams share state safely and prevents simultaneous conflicting applies.',
    },
  },
  'cncf-kcna': {
    'kubernetes-fundamentals': {
      question: 'What is the smallest deployable unit in Kubernetes?',
      options: ['Container', 'Pod', 'Node', 'Cluster'],
      correctIndex: 1,
      explanation: 'A Pod is the smallest deployable unit; it wraps one or more containers that share network and storage.',
    },
    'container-orchestration': {
      question: 'Which Kubernetes object ensures a specified number of identical Pod replicas are running?',
      options: ['Deployment', 'Secret', 'ConfigMap', 'Namespace'],
      correctIndex: 0,
      explanation: 'A Deployment manages ReplicaSets to maintain the desired number of Pod replicas and handle rolling updates.',
    },
    'cloud-native-architecture': {
      question: 'Which principle is central to cloud-native application design?',
      options: ['Monolithic, tightly coupled components', 'Loosely coupled microservices packaged in containers', 'Manual server configuration', 'Single points of failure'],
      correctIndex: 1,
      explanation: 'Cloud-native favors loosely coupled, independently deployable microservices, typically containerized.',
    },
    'cloud-native-observability-and-delivery': {
      question: 'Which open-source tool is commonly used to collect metrics in cloud-native systems?',
      options: ['Prometheus', 'Photoshop', 'MySQL', 'nginx'],
      correctIndex: 0,
      explanation: 'Prometheus is a CNCF monitoring tool that scrapes and stores time-series metrics for observability.',
    },
  },
  'cncf-cka': {
    'cluster-architecture-installation-and-configuration': {
      question: 'Which component is the cluster\'s key-value store holding all cluster state?',
      options: ['etcd', 'kubelet', 'kube-proxy', 'CoreDNS'],
      correctIndex: 0,
      explanation: 'etcd is the distributed key-value store that persists all Kubernetes cluster state; back it up regularly.',
    },
    'workloads-and-scheduling': {
      question: 'Which field influences on which node a Pod is scheduled based on node labels?',
      options: ['nodeSelector / affinity', 'imagePullPolicy', 'restartPolicy', 'hostname only'],
      correctIndex: 0,
      explanation: 'nodeSelector and node affinity constrain scheduling to nodes matching specified labels.',
    },
    'services-and-networking': {
      question: 'Which Service type exposes an application to external traffic via a cloud load balancer?',
      options: ['ClusterIP', 'NodePort', 'LoadBalancer', 'ExternalName'],
      correctIndex: 2,
      explanation: 'A Service of type LoadBalancer provisions an external cloud load balancer to expose the app publicly.',
    },
    'storage': {
      question: 'Which object requests persistent storage on behalf of a Pod?',
      options: ['PersistentVolumeClaim (PVC)', 'ConfigMap', 'Secret', 'Ingress'],
      correctIndex: 0,
      explanation: 'A PersistentVolumeClaim requests storage that is bound to a PersistentVolume and mounted by Pods.',
    },
    'troubleshooting': {
      question: 'Which command shows the logs of a container in a Pod?',
      options: ['kubectl logs', 'kubectl apply', 'kubectl label', 'kubectl cordon'],
      correctIndex: 0,
      explanation: '`kubectl logs <pod>` retrieves container logs, a first step in diagnosing application issues.',
    },
  },
  'cncf-ckad': {
    'application-design-and-build': {
      question: 'Which pattern runs a helper container alongside the main app container in the same Pod?',
      options: ['Sidecar', 'Singleton', 'Facade', 'Proxy-only'],
      correctIndex: 0,
      explanation: 'The sidecar pattern adds a helper container (e.g. logging, proxy) to the same Pod as the main app.',
    },
    'application-deployment': {
      question: 'Which strategy gradually replaces old Pods with new ones to avoid downtime?',
      options: ['Rolling update', 'Delete-all-then-create', 'Manual SSH', 'Cold restart'],
      correctIndex: 0,
      explanation: 'A rolling update incrementally replaces Pods, keeping the application available during the change.',
    },
    'application-observability-and-maintenance': {
      question: 'Which probe tells Kubernetes when a container is ready to receive traffic?',
      options: ['Readiness probe', 'Liveness probe', 'Startup probe', 'Health file'],
      correctIndex: 0,
      explanation: 'A readiness probe signals when a container can accept traffic; failing it removes the Pod from Service endpoints.',
    },
    'application-environment-config-and-security': {
      question: 'Which object stores sensitive values like passwords for use by Pods?',
      options: ['Secret', 'ConfigMap', 'Service', 'Ingress'],
      correctIndex: 0,
      explanation: 'A Secret stores sensitive data (base64-encoded) that Pods can consume as env vars or mounted files.',
    },
  },
  'cncf-cks': {
    'cluster-setup-and-hardening': {
      question: 'Which benchmark is commonly used to harden a Kubernetes cluster’s configuration?',
      options: ['CIS Kubernetes Benchmark', 'OSI model', 'RFC 1918', 'PEP 8'],
      correctIndex: 0,
      explanation: 'The CIS Kubernetes Benchmark provides consensus best practices for securely configuring clusters.',
    },
    'system-and-supply-chain-hardening': {
      question: 'Which practice reduces supply-chain risk in container images?',
      options: ['Scanning images for known vulnerabilities', 'Running as root always', 'Disabling image signing', 'Using the largest base image'],
      correctIndex: 0,
      explanation: 'Scanning images (and using minimal, signed base images) reduces the risk of shipping known vulnerabilities.',
    },
    'minimize-microservice-vulnerabilities': {
      question: 'Which Kubernetes feature restricts Pod-to-Pod network traffic?',
      options: ['NetworkPolicy', 'ConfigMap', 'HorizontalPodAutoscaler', 'Ingress class'],
      correctIndex: 0,
      explanation: 'A NetworkPolicy defines allowed ingress/egress between Pods, limiting lateral movement.',
    },
    'monitoring-logging-and-runtime-security': {
      question: 'Which tool provides runtime threat detection for Kubernetes by monitoring syscalls?',
      options: ['Falco', 'Helm', 'kustomize', 'kubectl'],
      correctIndex: 0,
      explanation: 'Falco is a CNCF runtime-security tool that detects anomalous behavior via system-call monitoring.',
    },
  },
// --- Agile / ITSM / Project management ------------
  'scrum-psm': {
    'scrum-theory-and-principles': {
      question: 'Scrum is founded on empiricism. Which three pillars uphold it?',
      options: ['Planning, Execution, Closure', 'Transparency, Inspection, Adaptation', 'Scope, Time, Cost', 'Roles, Events, Artifacts'],
      correctIndex: 1,
      explanation: 'Empirical process control in Scrum rests on transparency, inspection, and adaptation.',
    },
    'scrum-framework': {
      question: 'What is the maximum recommended length of a Sprint?',
      options: ['One week', 'One month', 'One quarter', 'One year'],
      correctIndex: 1,
      explanation: 'A Sprint is time-boxed to one month or less to limit risk and enable frequent inspection and adaptation.',
    },
    'roles-events-and-artifacts': {
      question: 'Who is accountable for maximizing the value of the product and managing the Product Backlog?',
      options: ['The Scrum Master', 'The Product Owner', 'The Developers', 'A project manager'],
      correctIndex: 1,
      explanation: 'The Product Owner is accountable for maximizing product value and for Product Backlog management.',
    },
    'definition-of-done-and-value': {
      question: 'What does the Definition of Done describe?',
      options: ['The Sprint length', 'The shared quality criteria an Increment must meet to be considered complete', 'The team’s vacation schedule', 'The Product Owner’s salary'],
      correctIndex: 1,
      explanation: 'The Definition of Done is a shared understanding of the quality state required for an Increment to be releasable.',
    },
  },
  'itil4-foundation': {
    'service-management-concepts': {
      question: 'In ITIL 4, value is best described as being:',
      options: ['Delivered solely by the provider', 'Co-created through active collaboration between provider and consumer', 'Determined only by cost', 'Fixed and unchanging'],
      correctIndex: 1,
      explanation: 'ITIL 4 emphasizes value co-creation through collaboration between the service provider and consumer.',
    },
    'guiding-principles': {
      question: 'Which ITIL 4 guiding principle recommends starting from the current state rather than building anew?',
      options: ['Focus on value', 'Start where you are', 'Keep it simple and practical', 'Optimize and automate'],
      correctIndex: 1,
      explanation: '"Start where you are" advises assessing and reusing what already exists before creating something new.',
    },
    'the-four-dimensions': {
      question: 'Which is one of ITIL 4’s four dimensions of service management?',
      options: ['Organizations and people', 'Sprint and backlog', 'Debit and credit', 'Compute and storage'],
      correctIndex: 0,
      explanation: 'The four dimensions are: organizations & people; information & technology; partners & suppliers; value streams & processes.',
    },
    'service-value-system': {
      question: 'Which practice restores normal service operation as quickly as possible after a disruption?',
      options: ['Incident management', 'Problem management', 'Change enablement', 'Continual improvement'],
      correctIndex: 0,
      explanation: 'Incident management aims to restore normal service as quickly as possible; problem management addresses root causes.',
    },
    'itil-practices': {
      question: 'Which practice is responsible for identifying and reducing the likelihood of recurring incidents by finding root causes?',
      options: ['Problem management', 'Service desk', 'Deployment management', 'Supplier management'],
      correctIndex: 0,
      explanation: 'Problem management investigates root causes to prevent recurring incidents and reduce their impact.',
    },
  },
  pmp: {
    people: {
      question: 'A leadership style where the manager prioritizes serving the team, removing impediments, and enabling growth is called:',
      options: ['Servant leadership', 'Autocratic leadership', 'Laissez-faire only', 'Micromanagement'],
      correctIndex: 0,
      explanation: 'Servant leadership focuses on serving and empowering the team – a hallmark of agile project leadership.',
    },
    process: {
      question: 'In a project schedule network, the critical path is:',
      options: ['The shortest path through the network', 'The longest path, determining the minimum project duration', 'The path with the most resources', 'Any path with float'],
      correctIndex: 1,
      explanation: 'The critical path is the longest sequence of dependent activities and sets the minimum project duration (zero float).',
    },
    'business-environment': {
      question: 'A project’s benefits realization is primarily concerned with:',
      options: ['Ensuring the project delivers the intended value to the organization', 'Buying the cheapest materials', 'Maximizing overtime', 'Reducing documentation'],
      correctIndex: 0,
      explanation: 'Benefits realization ensures the project’s outputs translate into the intended organizational value and outcomes.',
    },
  },
// — Philippine licensure —
  cle: {
    'criminal-jurisprudence-and-procedure': {
      question: 'Under the Revised Penal Code, which element must generally be present for a felony by dolo (deliberate intent)?',
      options: ['Negligence', 'Criminal intent (malice)', 'Accident', 'Mistake of fact'],
      correctIndex: 1,
      explanation: 'Felonies by dolo require malice or criminal intent; those by culpa arise from negligence or imprudence.',
    },
    'law-enforcement-administration': {
      question: 'Which agency is the primary law-enforcement organization responsible for maintaining peace and order in the Philippines?',
      options: ['Philippine National Police (PNP)', 'Bureau of Corrections', 'Bureau of Fire Protection', 'NBI only'],
      correctIndex: 0,
      explanation: 'The PNP is the national police force charged with law enforcement and maintaining peace and order.',
    },
    criminalistics: {
      question: 'Which forensic science identifies individuals through the unique ridge patterns on their fingers?',
      options: ['Dactyloscopy (fingerprinting)', 'Ballistics', 'Toxicology', 'Serology'],
      correctIndex: 0,
      explanation: 'Dactyloscopy is the study of fingerprints, whose ridge patterns are unique to each individual.',
    },
    'crime-detection-and-investigation': {
      question: 'The unbroken documentation of who handled evidence, when, and how, is called the:',
      options: ['Chain of custody', 'Corpus delicti', 'Modus operandi', 'Alibi'],
      correctIndex: 0,
      explanation: 'Chain of custody documents the seizure, control, and transfer of evidence to preserve its integrity in court.',
    },
    'correctional-administration': {
      question: 'Which agency has jurisdiction over national prisoners serving sentences of more than three years?',
      options: ['Bureau of Corrections (BuCor)', 'BJMP', 'PNP', 'PDEA'],
      correctIndex: 0,
      explanation: 'The Bureau of Corrections is responsible for the custody and rehabilitation of national (insular) prisoners.',
    },
    'criminal-sociology': {
      question: 'The theory that crime is learned through interaction with others is associated with:',
      options: ['Differential association', 'Atavism', 'Free will alone', 'Phrenology'],
      correctIndex: 0,
      explanation: "Sutherland's differential association theory holds that criminal behavior is learned through social interaction.",
    },
  },
  cele: {
    'mathematics-and-surveying': {
      question: 'A triangular lot has a base of 20 m and a height of 15 m. What is its area?',
      options: ['150 m²', '300 m²', '35 m²', '175 m²'],
      correctIndex: 0,
      explanation: 'Area of a triangle = 1/2 × base × height = 1/2 × 20 × 15 = 150 m².',
    },
    'hydraulics-and-geotechnical-engineering': {
      question: 'Bernoulli’s principle relates a fluid’s pressure to its:',
      options: ['Color', 'Velocity and elevation', 'Temperature only', 'Density only'],
      correctIndex: 1,
      explanation: 'Bernoulli’s equation relates pressure, velocity, and elevation head along a streamline for an ideal fluid.',
    },
    'structural-engineering-and-construction': {
      question: 'For a simply supported beam with a central point load, the maximum bending moment occurs at the:',
      options: ['Supports', 'Midspan', 'One-quarter point', 'It is zero everywhere'],
      correctIndex: 1,
      explanation: 'A central point load on a simply supported beam produces maximum bending moment (PL/4) at midspan.',
    },
    'transportation-engineering': {
      question: 'Superelevation on a highway curve is provided mainly to:',
      options: ['Improve drainage only', 'Counteract centrifugal force and aid vehicles in turning safely', 'Increase the speed limit', 'Reduce construction cost'],
      correctIndex: 1,
      explanation: 'Superelevation (banking) counteracts centrifugal force, helping vehicles negotiate curves safely.',
    },
  },
  cpale: {
    'financial-accounting-and-reporting': {
      question: 'Which equation is the foundation of double-entry accounting?',
      options: ['Assets = Liabilities + Equity', 'Revenue = Expenses - Assets', 'Assets = Revenue - Liabilities', 'Equity = Assets + Liabilities'],
      correctIndex: 0,
      explanation: 'The accounting equation, Assets = Liabilities + Equity, must always remain in balance.',
    },
    'advanced-financial-accounting-and-reporting': {
      question: 'In a partnership, in the absence of an agreement, profits are divided:',
      options: ['Equally among partners', 'Based on capital contributions only', 'To the managing partner only', 'Not at all'],
      correctIndex: 1,
      explanation: 'Absent an agreement, the Civil Code divides partnership profits in proportion to each partner’s capital contribution.',
    },
    'management-advisory-services': {
      question: 'If unit selling price is ₱50, variable cost is ₱30, and fixed costs are ₱100,000, what is the break-even point in units?',
      options: ['2,000', '5,000', '3,333', '10,000'],
      correctIndex: 1,
      explanation: 'Break-even units = fixed costs ÷ contribution margin per unit = 100,000 ÷ (50 - 30) = 5,000 units.',
    },
    auditing: {
      question: 'Which audit opinion is issued when financial statements are fairly presented in all material respects?',
      options: ['Unqualified (unmodified) opinion', 'Qualified opinion', 'Adverse opinion', 'Disclaimer of opinion'],
      correctIndex: 0,
      explanation: 'An unmodified (unqualified) opinion states the financial statements are fairly presented in all material respects.',
    },
    taxation: {
      question: 'Under the TRAIN law, an individual with annual taxable income not exceeding ₱250,000 is:',
      options: ['Exempt from income tax', 'Taxed at 32%', 'Taxed at 15%', 'Subject to VAT only'],
      correctIndex: 0,
      explanation: 'Under the TRAIN law, annual taxable income of ₱250,000 or less is exempt from personal income tax.',
    },
    'regulatory-framework-for-business-transactions': {
      question: 'Which is an essential requisite of a valid contract under the Civil Code?',
      options: ['Consent of the contracting parties', 'Notarization in all cases', 'Government approval always', 'A written form always'],
      correctIndex: 0,
      explanation: 'A valid contract requires consent, object certain, and cause of the obligation; most contracts need not be written.',
    },
  },
  bar: {
    'political-and-international-law': {
      question: 'Which principle divides government powers among the executive, legislative, and judicial branches?',
      options: ['Separation of powers', 'Judicial review', 'Eminent domain', 'Double jeopardy'],
      correctIndex: 0,
      explanation: 'Separation of powers allocates governmental authority among three co-equal branches with checks and balances.',
    },
    'labor-law-and-social-legislation': {
      question: 'The constitutional guarantee that workers cannot be dismissed without just or authorized cause is known as:',
      options: ['Security of tenure', 'Freedom of contract', 'Managerial prerogative', 'Quantum meruit'],
      correctIndex: 0,
      explanation: 'Security of tenure protects employees from dismissal except for just or authorized causes with due process.',
    },
    'civil-law': {
      question: 'In the law on obligations, an obligation to give a determinate thing includes the duty to:',
      options: ['Take care of it with the diligence of a good father of a family', 'Destroy it before delivery', 'Sell it to a third party', 'Ignore its preservation'],
      correctIndex: 0,
      explanation: 'The debtor must preserve a determinate thing with the diligence of a good father of a family pending delivery.',
    },
    'taxation-law': {
      question: 'The inherent power of the State to raise revenue for public needs is the power of:',
      options: ['Taxation', 'Eminent domain', 'Police power', 'Judicial review'],
      correctIndex: 0,
      explanation: 'Taxation is the inherent power of the State to levy charges to raise revenue for public purposes.',
    },
    'mercantile-and-commercial-law': {
      question: 'Which is a requirement for an instrument to be negotiable under the Negotiable Instruments Law?',
      options: [
        'It must contain an unconditional promise or order to pay a sum certain in money',
        'It must be notarized',
        'It must be in a foreign language',
        'It must be registered with the SEC',
      ],
      correctIndex: 0,
      explanation: 'Negotiability requires, among others, an unconditional promise or order to pay a sum certain in money.',
    },
    'criminal-law': {
      question: 'Under the Revised Penal Code, an act is justifying (no criminal liability) in the case of:',
      options: ['Self-defense with all its elements present', 'Premeditated revenge', 'Mistaken identity', 'Voluntary intoxication'],
      correctIndex: 0,
      explanation: 'Self-defense, when its elements concur, is a justifying circumstance that exempts the actor from criminal liability.',
    },
    'remedial-law': {
      question: 'Which court concept refers to the authority of a court to hear and decide a case?',
      options: ['Jurisdiction', 'Venue only', 'Res judicata', 'Estoppel'],
      correctIndex: 0,
      explanation: 'Jurisdiction is the power of a court to hear, try, and decide a case; venue is merely the place of trial.',
    },
    'legal-and-judicial-ethics': {
      question: 'A lawyer’s duty to keep client information confidential is embodied in the principle of:',
      options: ['Attorney-client privilege', 'Forum shopping', 'Champerty', 'Barratry'],
      correctIndex: 0,
      explanation: 'Attorney-client privilege and the duty of confidentiality protect client communications from disclosure.',
    },
  },
  let: {
    'general-education': {
      question: 'Which branch of government in the Philippines is primarily responsible for making laws?',
      options: ['The Legislative (Congress)', 'The Executive', 'The Judiciary', 'The Commission on Elections'],
      correctIndex: 0,
      explanation: 'The Legislative branch (Congress: Senate and House of Representatives) enacts the country’s laws.',
    },
    'professional-education': {
      question: 'In Bloom’s Taxonomy (revised), which is the highest level of cognitive skill?',
      options: ['Remembering', 'Understanding', 'Applying', 'Creating'],
      correctIndex: 3,
      explanation: 'The revised Bloom’s Taxonomy orders skills from Remembering up to Creating, the highest-order thinking skill.',
    },
  },
  nle: {
    'foundations-of-nursing': {
      question: 'What is the first step of the nursing process?',
      options: ['Assessment', 'Diagnosis', 'Implementation', 'Evaluation'],
      correctIndex: 0,
      explanation: 'The nursing process begins with Assessment (data collection), followed by Diagnosis, Planning, Implementation, and Evaluation.',
    },
    'maternal-and-child-nursing': {
      question: 'Which maneuver is used to determine fetal position and presentation by abdominal palpation?',
      options: ['Leopold’s maneuvers', 'Valsalva maneuver', 'Heimlich maneuver', 'Credé’s maneuver'],
      correctIndex: 0,
      explanation: 'Leopold’s maneuvers are systematic abdominal palpations used to assess fetal lie, presentation, and position.',
    },
    'medical-surgical-nursing': {
      question: 'Following the ABC priority, which is assessed first in an emergency?',
      options: ['Airway', 'Breathing', 'Circulation', 'Disability'],
      correctIndex: 0,
      explanation: 'The ABC framework prioritizes Airway first, then Breathing, then Circulation.',
    },
    'psychiatric-nursing': {
      question: 'Which is an example of a therapeutic communication technique?',
      options: ['Offering false reassurance', 'Active listening and reflecting feelings', 'Giving personal opinions', 'Changing the subject'],
      correctIndex: 1,
      explanation: 'Active listening and reflecting the client’s feelings are therapeutic; false reassurance and advice-giving are non-therapeutic.',
    },
  },
  fsoe: {
    'philippine-and-world-history': {
      question: 'Who is regarded as the Philippine national hero, executed in 1896 for his writings against Spanish rule?',
      options: ['Andrés Bonifacio', 'José Rizal', 'Emilio Aguinaldo', 'Apolinario Mabini'],
      correctIndex: 1,
      explanation: 'José Rizal, author of Noli Me Tángere and El Filibusterismo, was executed in 1896 and is the national hero.',
    },
    'foreign-affairs-and-international-relations': {
      question: 'Which principle of diplomacy protects an ambassador from arrest and prosecution in the host country?',
      options: ['Diplomatic immunity', 'Extradition', 'Non-refoulement', 'Most-favored-nation'],
      correctIndex: 0,
      explanation: 'Diplomatic immunity, under the Vienna Convention, shields accredited diplomats from the host state’s jurisdiction.',
    },
  },
// --- TESDA skills certifications ----------------
  'tesda-bookkeeping': {
    'journalizing-transactions': {
      question: 'When a business receives cash from a customer, which account is debited?',
      options: ['Cash', 'Accounts Payable', 'Capital', 'Sales Returns'],
      correctIndex: 0,
      explanation: 'Cash is an asset; an increase in assets is recorded as a debit. Cash is debited when money is received.',
    },
    'posting-transactions': {
      question: 'Posting is the process of transferring amounts from the journal to the:',
      options: ['Ledger', 'Trial balance', 'Income statement', 'Bank statement'],
      correctIndex: 0,
      explanation: 'Posting transfers journal entries to the appropriate accounts in the general ledger.',
    },
    'trial-balance': {
      question: 'A trial balance is prepared to verify that:',
      options: ['Total debits equal total credits', 'The business is profitable', 'Cash is sufficient', 'Taxes are paid'],
      correctIndex: 0,
      explanation: 'A trial balance checks that total debits equal total credits, confirming the ledger is arithmetically balanced.',
    },
    'financial-statements': {
      question: 'Which financial statement reports a company’s financial position at a specific date?',
      options: ['Balance sheet (statement of financial position)', 'Income statement', 'Cash flow statement', 'Statement of changes in equity'],
      correctIndex: 0,
      explanation: 'The balance sheet shows assets, liabilities, and equity at a point in time – the entity’s financial position.',
    },
  },
  'tesda-css': {
    'installing-computer-systems': {
      question: 'What does the POST (Power-On Self-Test) do when a computer starts?',
      options: ['Checks essential hardware components', 'Formats the hard drive', 'Installs the operating system', 'Connects to the internet'],
      correctIndex: 0,
      explanation: 'The POST verifies that essential hardware (CPU, memory, etc.) is functioning before the OS loads.',
    },
    'setting-up-networks': {
      question: 'Which connector is used to terminate a twisted-pair (UTP) Ethernet cable?',
      options: ['RJ-45', 'RJ-11', 'BNC', 'USB-C'],
      correctIndex: 0,
      explanation: 'RJ-45 connectors terminate UTP Ethernet cables; RJ-11 is used for telephone lines.',
    },
    'configuring-computer-systems': {
      question: 'Which practice best protects shared folders from unauthorized access?',
      options: ['Setting appropriate user permissions', 'Disabling the firewall', 'Sharing with Everyone: Full Control', 'Using no password'],
      correctIndex: 0,
      explanation: 'Assigning least-privilege user permissions restricts shared-folder access to authorized users.',
    },
    'maintaining-and-repairing': {
      question: 'Which precaution prevents electrostatic discharge (ESD) damage when handling components?',
      options: ['Wearing an anti-static wrist strap', 'Working on a carpet', 'Touching the components with wet hands', 'Leaving the PSU plugged in and on'],
      correctIndex: 0,
      explanation: 'An anti-static wrist strap safely grounds you, preventing ESD from damaging sensitive components.',
    },
  },
  'tesda-smaw': {
    'weld-carbon-steel-plates': {
      question: 'In welding, position 1G refers to welding in the:',
      options: ['Flat position', 'Vertical position', 'Overhead position', 'Horizontal position'],
      correctIndex: 0,
      explanation: '1G designates a groove weld in the flat position – the easiest and most common welding position.',
    },
    'weld-carbon-steel-pipes': {
      question: 'Which pipe welding position has the pipe fixed horizontally and unable to be rotated?',
      options: ['5G', '1G', '2F', '1F'],
      correctIndex: 0,
      explanation: 'In 5G, the pipe is horizontal and fixed (cannot rotate), so the welder must weld around it.',
    },
    'perform-fillet-and-groove-welds': {
      question: 'A weld joining two surfaces at approximately a right angle, forming a triangular cross-section, is a:',
      options: ['Fillet weld', 'Groove weld', 'Plug weld', 'Spot weld'],
      correctIndex: 0,
      explanation: 'A fillet weld joins surfaces meeting at roughly 90° (e.g. T-joints, lap joints) with a triangular cross-section.',
    },
    'occupational-safety-and-health': {
      question: 'Which PPE protects a welder’s eyes from harmful arc radiation?',
      options: ['A welding helmet with the proper shade lens', 'Regular sunglasses', 'Clear safety glasses only', 'No eye protection'],
      correctIndex: 0,
      explanation: 'A welding helmet with an appropriate shade filter protects the eyes from intense arc light and UV/IR radiation.',
    },
  },
  'tesda-eim': {
    'install-electrical-wiring': {
      question: 'In Philippine wiring color coding, which color is commonly used for the equipment grounding conductor?',
      options: ['Green (or green with yellow stripe)', 'Red', 'Black', 'Blue'],
      correctIndex: 0,
      explanation: 'Green (or green-with-yellow) is the standard color for the equipment grounding conductor.',
    },
    'install-wiring-devices': {
      question: 'A convenience outlet (receptacle) in a residential circuit is connected in:',
      options: ['Parallel', 'Series', 'Series-parallel with the main breaker', 'Isolation'],
      correctIndex: 0,
      explanation: 'Receptacles are wired in parallel so each device receives the same voltage independently.',
    },
    'install-electrical-protective-devices': {
      question: 'What is the primary function of a circuit breaker?',
      options: ['To protect the circuit by interrupting current during overload or short circuit', 'To increase voltage', 'To store electricity', 'To convert AC to DC'],
      correctIndex: 0,
      explanation: 'A circuit breaker automatically interrupts current during overloads or short circuits to protect wiring and equipment.',
    },
    'occupational-safety-and-health': {
      question: 'Before working on an electrical circuit, which safety procedure prevents accidental energizing?',
      options: ['Lockout/Tagout (LOTO)', 'Wearing sunglasses', 'Working faster', 'Removing the ground wire'],
      correctIndex: 0,
      explanation: 'Lockout/Tagout de-energizes and secures equipment so it cannot be accidentally powered on during work.',
    },
  },
  'tesda-cookery': {
    'prepare-appetizers-and-salads': {
      question: 'The French term for having all ingredients prepared and organized before cooking is:',
      options: ['Mise en place', 'Sous vide', 'Flambé', 'Au gratin'],
      correctIndex: 0,
      explanation: '"Mise en place" (everything in its place) means all ingredients are measured and prepped before cooking begins.',
    },
    'prepare-soups-and-stocks': {
      question: 'A clear stock made by simmering bones, mirepoix, and aromatics is the base for many:',
      options: ['Soups and sauces', 'Desserts', 'Salads', 'Breads'],
      correctIndex: 0,
      explanation: 'Stock, made by simmering bones and aromatics, forms the flavor base for many soups and sauces.',
    },
    'prepare-poultry-and-meat-dishes': {
      question: 'What is the minimum safe internal cooking temperature for poultry?',
      options: ['74°C (165°F)', '40°C (104°F)', '50°C (122°F)', '60°C (140°F)'],
      correctIndex: 0,
      explanation: 'Poultry must reach an internal temperature of 74°C (165°F) to be safe from harmful bacteria like Salmonella.',
    },
    'prepare-desserts': {
      question: 'Which leavening agent releases carbon dioxide to make baked goods rise?',
      options: ['Baking powder', 'Salt', 'Gelatin', 'Cornstarch'],
      correctIndex: 0,
      explanation: 'Baking powder releases CO2 when moistened and heated, causing baked goods to rise.',
    },
    'food-safety-and-sanitation': {
      question: 'The temperature "danger zone" in which bacteria multiply rapidly is approximately:',
      options: ['5°C to 60°C (41°F-140°F)', '-10°C to 0°C', '70°C to 100°C', 'Below freezing only'],
      correctIndex: 0,
      explanation: 'Between about 5°C and 60°C, bacteria grow rapidly; food should not be held in this range for long.',
    },
  },
  'tesda-housekeeping': {
    'provide-housekeeping-services-to-guests': {
      question: 'When a guest requests extra towels, the housekeeping attendant should:',
      options: ['Deliver them promptly and courteously', 'Ignore the request', 'Tell the guest to get them elsewhere', 'Charge a large fee without notice'],
      correctIndex: 0,
      explanation: 'Prompt, courteous fulfillment of guest requests is central to quality housekeeping service.',
    },
    'clean-and-prepare-rooms': {
      question: 'To avoid cross-contamination, which area should generally be cleaned LAST in a guest room?',
      options: ['The toilet/bathroom', 'The bed', 'The desk', 'The windows'],
      correctIndex: 0,
      explanation: 'Cleaning from cleanest to dirtiest, the toilet/bathroom is done last to prevent spreading contaminants.',
    },
    'provide-valet-and-laundry-services': {
      question: 'A care label showing a tub with a hand in it means the garment should be:',
      options: ['Hand washed', 'Machine washed hot', 'Bleached', 'Tumble dried on high'],
      correctIndex: 0,
      explanation: 'A wash tub with a hand symbol indicates the item should be hand washed, not machine washed.',
    },
    'occupational-safety-and-health': {
      question: 'When using cleaning chemicals, the attendant should FIRST:',
      options: ['Read the label and Safety Data Sheet (SDS)', 'Mix all chemicals together', 'Pour without measuring', 'Remove all ventilation'],
      correctIndex: 0,
      explanation: 'Reading the label and SDS ensures safe handling, correct dilution, and proper PPE; never mix chemicals arbitrarily.',
    },
  },
// ── Non-English language proficiency ──
  jlpt: {
    vocabulary: {
      question: 'What does the Japanese word「みず (mizu)」mean?',
      options: ['Water', 'Fire', 'Book', 'Mountain'],
      correctIndex: 0,
      explanation: '「みず」(mizu) means "water." 「ひ」is fire, 「ほん」is book, and 「やま」is mountain.',
    },
    grammar: {
      question: 'Choose the correct particle:「わたし ____ がくせいです。」(I am a student.)',
      options: ['は (wa)', 'を (o)', 'へ (e)', 'から (kara)'],
      correctIndex: 0,
      explanation: 'The topic-marking particle「は」(wa) marks「わたし」as the topic: "As for me, (I) am a student."',
    },
    reading: {
      question: 'Read:「これは ほんです。」What is being described?',
      options: ['This is a book.', 'That is a pen.', 'This is water.', 'That is a car.'],
      correctIndex: 0,
      explanation: '「これは ほんです」means "This is a book." 「これ」= this, 「ほん」= book, 「です」= is.',
    },
    listening: {
      question: 'You hear:「いま なんじ ですか。」What is the speaker asking?',
      options: ['What time is it now?', 'How are you?', 'Where are you?', 'What is your name?'],
      correctIndex: 0,
      explanation: '「いま なんじ ですか」means "What time is it now?" — 「いま」= now, 「なんじ」= what time.',
    },
  },
  hsk: {
    listening: {
      question: 'You hear:「你好! (Nǐ hǎo!)」What does the speaker say?',
      options: ['Hello!', 'Goodbye!', 'Thank you!', 'Sorry!'],
      correctIndex: 0,
      explanation: '「你好」(Nǐ hǎo) means "Hello." 「再见」is goodbye, 「谢谢」is thank you, and 「对不起」is sorry.',
    },
    reading: {
      question: 'What does the Chinese word「谢谢 (xièxie)」mean?',
      options: ['Thank you', 'Hello', 'Yes', 'Water'],
      correctIndex: 0,
      explanation: '「谢谢 (xièxie)」means "thank you."',
    },
    writing: {
      question: 'Which character means "person"?',
      options: ['人', '水', '大', '山'],
      correctIndex: 0,
      explanation: '「人」(rén) means "person." 「水」is water, 「大」is big, and 「山」is mountain.',
    },
  },
  topik: {
    listening: {
      question: 'You hear:「안녕하세요 (annyeonghaseyo).」What does the speaker say?',
      options: ['Hello', 'Goodbye', 'Thank you', 'Excuse me'],
      correctIndex: 0,
      explanation: '「안녕하세요」is a polite "hello/greeting" in Korean.',
    },
    reading: {
      question: 'What does the Korean word「감사합니다 (gamsahamnida)」mean?',
      options: ['Thank you', 'Hello', 'Yes', 'Water'],
      correctIndex: 0,
      explanation: '「감사합니다」means "thank you" (formal/polite) in Korean.',
    },
  },
};
/**
 * Resolve the sample questions to show for a subject on its landing page.
 * Returns an empty array when nothing is authored for the subject.
 */
export function resolveSampleQuestions(examSlug: string, subject: ExamSubject): ExamSampleQuestion[] {
  if (subject.sampleQuestions && subject.sampleQuestions.length > 0) {
    return subject.sampleQuestions;
  }

  const byExam = SAMPLE_QUESTIONS_BY_EXAM[examSlug]?.[subject.slug];
  if (byExam) {
    return [byExam];
  }

  const bySubject = SAMPLE_QUESTIONS_BY_SUBJECT[normalizeSubjectKey(subject.key)];
  if (bySubject) {
    return [bySubject];
  }

  return [];
}
