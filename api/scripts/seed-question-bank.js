/* eslint-disable no-console */
/**
 * Curated question bank for realistic seeding.
 *
 * The registry defines ~250 distinct subject keys across 76 exams. Authoring a
 * bespoke bank for every one is impractical, so questions are organised by
 * broad **subject family** (math, science, english, reading, reasoning,
 * filipino, general knowledge, and common IT-cert families). Each exam
 * subject is mapped to a family via {@link resolveFamily}; niche subjects that
 * match no family fall back to a generic (but clearly-labelled) item.
 *
 * Every entry lists the correct answer first (`correct`) plus three
 * `distractors`; the seeder rotates the correct answer across A-D so stored
 * questions have an even answer-key distribution.
 */
/**
 * @typedef {{stem: string, correct: string, distractors: [string,string,string], subtopic: string, difficulty: "easy"|"medium"| "hard"|"very_hard", rationale: string}} BankEntry
 */
/**
 * @type {Record<string, BankEntry[]>}
 */
export const BANK = {
math: [
    {
        stem: 'If 3x - 7 = 11, what is the value of x?',
        correct: '6',
        distractors: ['4', '3', '9'],
        subtopic: 'Algebra',
        difficulty: 'easy',
        rationale: 'Add 7 to both sides: 3x = 18, then divide by 3 to get x = 6.'
    },
    {
        stem: 'What is 15% of 240?',
        correct: '36',
        distractors: ['24', '32', '40'],
        subtopic: 'Percentages',
        difficulty: 'easy',
        rationale: '15% = 0.15, and 0.15 × 240 = 36.'
    },
    {
        stem: 'A car travels 180 km in 3 hours. What is its average speed?',
        correct: '60 km/h',
        distractors: ['54 km/h', '90 km/h', '45 km/h'],
        subtopic: 'Rate problems',
        difficulty: 'easy',
        rationale: 'Average speed = distance ÷ time = 180 ÷ 3 = 60 km/h.'
    },
    {
        stem: 'What is the perimeter of a rectangle with length 8 cm and width 5 cm?',
        correct: '26 cm',
        distractors: ['40 cm', '13 cm', '18 cm'],
        subtopic: 'Geometry',
        difficulty: 'easy',
        rationale: 'Perimeter = 2 × (length + width) = 2 × (8 + 5) = 26 cm.'
    },
    {
        stem: 'Solve for x: x² - 9 = 0.',
        correct: 'x = 3 or x = -3',
        distractors: ['x = 3 only', 'x = 9 or x = -9', 'x = 81'],
        subtopic: 'Quadratics',
        difficulty: 'medium',
        rationale: 'x² = 9, so x = ±3 (both roots satisfy the equation).'
    },
    {
        stem: 'What is the value of 2³ + 3²?',
        correct: '17',
        distractors: ['15', '12', '13'],
        subtopic: 'Exponents',
        difficulty: 'easy',
        rationale: '2³ = 8 and 3² = 9, so 8 + 9 = 17.'
    },
    {
        stem: 'Simplify: 3/4 + 1/8.',
        correct: '7/8',
        distractors: ['4/12', '1/2', '5/8'],
        subtopic: 'Fractions',
        difficulty: 'medium',
        rationale: 'Convert to eighths: 6/8 + 1/8 = 7/8.'
    },
    {
        stem: 'The average of 12, 18, and 30 is:',
        correct: '20',
        distractors: ['18', '22', '24'],
        subtopic: 'Statistics',
        difficulty: 'easy',
        rationale: 'Mean = (12 + 18 + 30) ÷ 3 = 60 ÷ 3 = 20.'
    },
],
science: [
    {
        stem: 'Which gas do plants absorb from the atmosphere during photosynthesis?',
        correct: 'Carbon dioxide',
        distractors: ['Oxygen', 'Nitrogen', 'Hydrogen'],
        subtopic: 'Biology',
        difficulty: 'easy',
        rationale: 'Plants take in carbon dioxide and release oxygen during photosynthesis.',
    },
    {
        stem: 'What is the chemical formula for water?',
        correct: 'H₂O',
        distractors: ['CO₂', 'O₂', 'HO'],
        subtopic: 'Chemistry',
        difficulty: 'easy',
        rationale: 'Water is two hydrogen atoms bonded to one oxygen atom: H₂O.',
    },
    {
        stem: 'Which organelle is known as the powerhouse of the cell?',
        correct: 'Mitochondrion',
        distractors: ['Nucleus', 'Ribosome', 'Golgi apparatus'],
        subtopic: 'Cell biology',
        difficulty: 'medium',
        rationale: 'Mitochondria generate ATP through cellular respiration.',
    },
    {
        stem: 'What force pulls objects toward the center of the Earth?',
        correct: 'Gravity',
        distractors: ['Friction', 'Magnetism', 'Tension'],
        subtopic: 'Physics',
        difficulty: 'easy',
        rationale: "Gravity is the attractive force that pulls masses toward Earth's center.",
    },
    {
        stem: 'At sea level, water boils at approximately what temperature?',
        correct: '100 °C',
        distractors: ['0 °C', '50 °C', '212 °C'],
        subtopic: 'Physics',
        difficulty: 'easy',
        rationale: 'Water boils at 100 °C (212 °F) at standard atmospheric pressure.',
    },
    {
        stem: 'Which of the following is the best conductor of electricity?',
        correct: 'Copper',
        distractors: ['Rubber', 'Wood', 'Glass'],
        subtopic: 'Physics',
        difficulty: 'easy',
        rationale: 'Copper is a metal with free electrons, making it an excellent conductor.',
    },
    {
        stem: 'Which planet in our solar system is known as the Red Planet?',
        correct: 'Mars',
        distractors: ['Venus', 'Jupiter', 'Mercury'],
        subtopic: 'Earth science',
        difficulty: 'easy',
        rationale: 'Iron oxide (rust) on its surface gives Mars a reddish appearance.',
    },
    {
        stem: 'The process by which liquid water changes into water vapor is called:',
        correct: 'Evaporation',
        distractors: ['Condensation', 'Precipitation', 'Sublimation'],
        subtopic: 'Earth science',
        difficulty: 'easy',
        rationale: 'Evaporation is the phase change from liquid to gas below the boiling point.',
    },
],
english: [
    {
        stem: 'Choose the correctly punctuated sentence.',
        correct: 'She asked, \u201cWhere are you going?\u201d',
        distractors: ['She asked \u201cwhere are you going?\u201d', 'She asked, where are you going?', 'She asked \u201cWhere are you going\u201d.'],
        subtopic: 'Punctuation',
        difficulty: 'medium',
        rationale: 'A comma precedes the quotation and the question mark stays inside the quotes.'
    },
    {
        stem: 'Select the word that is closest in meaning to \u201cabundant.\u201d',
        correct: 'Plentiful',
        distractors: ['Scarce', 'Empty', 'Rare'],
        subtopic: 'Vocabulary',
        difficulty: 'easy',
        rationale: '\u201cAbundant\u201d means existing in large quantities, i.e., plentiful.'
    },
    {
        stem: 'Select the antonym of \u201cancient.\u201d',
        correct: 'Modern',
        distractors: ['Antique', 'Aged', 'Historic'],
        subtopic: 'Vocabulary',
        difficulty: 'easy',
        rationale: '\u201cAncient\u201d means very old; its opposite is \u201cmodern.\u201d'
    },
    {
        stem: 'Identify the verb in: \u201cThe children played in the park.\u201d',
        correct: 'played',
        distractors: ['children', 'park', 'in'],
        subtopic: 'Parts of speech',
        difficulty: 'easy',
        rationale: '\u201cPlayed\u201d expresses the action performed by the subject.'
    },
    {
        stem: 'Choose the grammatically correct sentence.',
        correct: 'She doesn\u2019t have any money.',
        distractors: ['She don\u2019t have no money.', 'She doesn\u2019t has any money.', 'She don\u2019t has money.'],
        subtopic: 'Grammar',
        difficulty: 'medium',
        rationale: 'Third-person singular takes \u201cdoesn\u2019t\u201d with a single negative and base verb \u201chave.\u201d'
    },
    {
        stem: 'Complete the analogy: Hand is to Glove as Foot is to ___.',
        correct: 'Sock',
        distractors: ['Toe', 'Leg', 'Walk'],
        subtopic: 'Analogy',
        difficulty: 'medium',
        rationale: 'A glove covers the hand just as a sock covers the foot.'
    },
    {
        stem: 'Which word is spelled correctly?',
        correct: 'Accommodate',
        distractors: ['Acommodate', 'Accomodate', 'Acomodate'],
        subtopic: 'Spelling',
        difficulty: 'medium',
        rationale: '\u201cAccommodate\u201d has double c and double m.'
    },
    {
        stem: 'Complete: \u201cNeither the students nor the teacher ___ present.\u201d',
        correct: 'was',
        distractors: ['were', 'are', 'be'],
        subtopic: 'Subject-verb agreement',
        difficulty: 'hard',
        rationale: 'With \u201cneither...nor,\u201d the verb agrees with the nearer subject \u201cteacher\u201d (singular).'
    },
],
reading: [
    {
        stem: '\u201cMaria studied all night for her exam and felt confident the next morning.\u201d What can be inferred about Maria?',
        correct: 'She was well-prepared for the exam.',
        distractors: ['She did not study at all.', 'She failed the exam.', 'She arrived late to the exam.'],
        subtopic: 'Inference',
        difficulty: 'medium',
        rationale: 'Studying all night and feeling confident implies she was well-prepared.'
    },
    {
        stem: 'Which word best completes the sentence: \u201cThe storm was so ____ that the flight was canceled.\u201d',
        correct: 'severe',
        distractors: ['mild', 'pleasant', 'gentle'],
        subtopic: 'Context clues',
        difficulty: 'easy',
        rationale: 'A canceled flight signals a strong, i.e., severe, storm.'
    },
    {
        stem: '\u201cThe library will be closed on Sunday for maintenance.\u201d On which day is the library closed?',
        correct: 'Sunday',
        distractors: ['Monday', 'Saturday', 'Friday'],
        subtopic: 'Literal comprehension',
        difficulty: 'easy',
        rationale: 'The passage states the library is closed on Sunday.'
    },
    {
        stem: 'What is the main purpose of a topic sentence in a paragraph?',
        correct: 'To state the paragraph\u2019s main idea.',
        distractors: ['To conclude the entire essay.', 'To provide a citation.', 'To add an unrelated detail.'],
        subtopic: 'Main idea',
        difficulty: 'medium',
        rationale: 'A topic sentence introduces the central idea the paragraph develops.'
    },
    {
        stem: '\u201cDespite the heavy rain, the marathon continued as scheduled.\u201d The word \u201cdespite\u201d signals a relationship of:',
        correct: 'contrast',
        distractors: ['cause', 'time', 'addition'],
        subtopic: 'Signal words',
        difficulty: 'medium',
        rationale: '\u201cDespite\u201d introduces a contrast between the rain and the event continuing.'
    },
    {
        stem: 'To \u201cinfer\u201d while reading means to:',
        correct: 'draw a conclusion from evidence in the text.',
        distractors: ['copy sentences word for word.', 'skip difficult passages.', 'memorize every detail.'],
        subtopic: 'Reading skills',
        difficulty: 'easy',
        rationale: 'Inference is reasoning to a conclusion using textual clues.'
    },
],
reasoning: [
    {
        stem: 'What number comes next in the series: 2, 4, 8, 16, __?',
        correct: '32',
        distractors: ['24', '20', '18'],
        subtopic: 'Number series',
        difficulty: 'easy',
        rationale: 'Each term doubles the previous one, so 16 × 2 = 32.'
    },
    {
        stem: 'Which number completes the pattern: 1, 4, 9, 16, __?',
        correct: '25',
        distractors: ['20', '24', '18'],
        subtopic: 'Number series',
        difficulty: 'medium',
        rationale: 'The terms are perfect squares (1², 2², 3², 4²), so the next is 5² = 25.'
    },
    {
        stem: 'If all roses are flowers and some flowers fade quickly, which statement must be possible?',
        correct: 'Some roses may fade quickly.',
        distractors: ['All flowers are roses.', 'No roses fade quickly.', 'All roses fade quickly.'],
        subtopic: 'Logical reasoning',
        difficulty: 'hard',
        rationale: 'Since roses are flowers, it is possible (not certain) that some fade quickly.'
    },
    {
        stem: 'Find the odd one out: Dog, Cat, Lion, Rose.',
        correct: 'Rose',
        distractors: ['Dog', 'Cat', 'Lion'],
        subtopic: 'Classification',
        difficulty: 'easy',
        rationale: 'Dog, cat, and lion are animals; rose is a plant.'
    },
    {
        stem: 'If each letter is shifted one place forward (MONDAY \u2192 NPOEBZ), how is \u201cCAT\u201d coded?',
        correct: 'DBU',
        distractors: ['DBV', 'CBU', 'DAU'],
        subtopic: 'Coding-decoding',
        difficulty: 'medium',
        rationale: 'Shift each letter by +1: C\u2192D, A\u2192B, T\u2192U, giving DBU.'
    },
    {
        stem: 'Complete the series: 3, 6, 9, 12, __?',
        correct: '15',
        distractors: ['14', '18', '21'],
        subtopic: 'Number series',
        difficulty: 'easy',
        rationale: 'The series increases by 3 each time, so 12 + 3 = 15.'
    },
],
filipino: [
    {
        stem: 'Ano ang kasingkahulugan ng salitang \u201cmasaya\u201d?',
        correct: 'Maligaya',
        distractors: ['Malungkot', 'Galit', 'Takot'],
        subtopic: 'Bokabularyo',
        difficulty: 'easy',
        rationale: 'Ang \u201cmasaya\u201d ay kasingkahulugan ng \u201cmaligaya.\u201d',
    },
    {
        stem: 'Ano ang kasalungat ng salitang \u201cmaliwanag\u201d?',
        correct: 'Madilim',
        distractors: ['Maaraw', 'Maningning', 'Malinaw'],
        subtopic: 'Bokabularyo',
        difficulty: 'easy',
        rationale: 'Ang kasalungat ng \u201cmaliwanag\u201d ay \u201cmadilim.\u201d',
    },
    {
        stem: 'Aling salita ang pandiwa sa pangungusap: \u201cTumakbo ang bata sa parke\u201d?',
        correct: 'Tumakbo',
        distractors: ['bata', 'parke', 'ang'],
        subtopic: 'Balarila',
        difficulty: 'easy',
        rationale: 'Ang \u201ctumakbo\u201d ang nagsasaad ng kilos o pandiwa.',
    },
    {
        stem: 'Ano ang tawag sa pangungusap na nagtatanong?',
        correct: 'Patanong',
        distractors: ['Pasalaysay', 'Pautos', 'Padamdam'],
        subtopic: 'Uri ng pangungusap',
        difficulty: 'easy',
        rationale: 'Ang pangungusap na nagtatanong ay tinatawag na patanong.',
    },
    {
        stem: 'Ilang patinig mayroon ang alphabetong Filipino?',
        correct: 'Lima',
        distractors: ['Apat', 'Anim', 'Pito'],
        subtopic: 'Ponetika',
        difficulty: 'easy',
        rationale: 'Ang mga patinig ay a, e, i, o, u \u2014 limang patinig.',
    },
    {
        stem: 'Alin ang wastong baybay?',
        correct: 'Karunungan',
        distractors: ['Karunongan', 'Karunungan', 'Karonungan'],
        subtopic: 'Ispeling',
        difficulty: 'medium',
        rationale: 'Ang wastong baybay ay \u201ckarunungan.\u201d',
    },
],
general: [
    {
        stem: 'Who is regarded as the national hero of the Philippines?',
        correct: 'Jose Rizal',
        distractors: ['Andres Bonifacio', 'Emilio Aguinaldo', 'Apolinario Mabini'],
        subtopic: 'Philippine history',
        difficulty: 'easy',
        rationale: 'Dr. Jose Rizal is widely honored as the Philippine national hero.',
    },
    {
        stem: 'What is the capital city of the Philippines?',
        correct: 'Manila',
        distractors: ['Cebu', 'Davao', 'Baguio'],
        subtopic: 'Geography',
        difficulty: 'easy',
        rationale: 'Manila is the capital of the Philippines.',
    },
    {
        stem: 'In what year did the Philippines declare independence from Spain?',
        correct: '1898',
        distractors: ['1946', '1521', '1902'],
        subtopic: 'Philippine history',
        difficulty: 'medium',
        rationale: 'Philippine independence from Spain was declared on June 12, 1898.',
    },
    {
        stem: 'Who wrote the novel \u201cNoli Me T\u00e1ngere\u201d?',
        correct: 'Jose Rizal',
        distractors: ['Francisco Balagtas', 'Nick Joaquin', 'Lualhati Bautista'],
        subtopic: 'Literature',
        difficulty: 'easy',
        rationale: 'Jose Rizal authored Noli Me T\u00e1ngere, published in 1887.',
    },
    {
        stem: 'What is the highest mountain in the Philippines?',
        correct: 'Mount Apo',
        distractors: ['Mount Mayon', 'Mount Pulag', 'Mount Pinatubo'],
        subtopic: 'Geography',
        difficulty: 'medium',
        rationale: 'Mount Apo in Mindanao is the highest peak in the Philippines.',
    },
    {
        stem: 'Which branch of the Philippine government makes the laws?',
        correct: 'The Legislative branch',
        distractors: ['The Executive branch', 'The Judicial branch', 'The Commission on Elections'],
        subtopic: 'Civics',
        difficulty: 'medium',
        rationale: 'Congress (the Legislature) enacts laws; the Executive enforces and the Judiciary interprets them.',
    },
],
cloud: [
    {
        stem: 'Which cloud pricing model lets you pay only for the compute time you use with no long-term commitment?',
        correct: 'On-Demand',
        distractors: ['Reserved Instances', 'Savings Plans', 'Dedicated Hosts'],
        subtopic: 'Cloud economics',
        difficulty: 'easy',
        rationale: 'On-Demand pricing charges per use with no upfront commitment.',
    },
    {
        stem: 'What does the \u201celasticity\u201d of cloud computing refer to?',
        correct: 'Automatically scaling resources up or down based on demand.',
        distractors: ['The physical durability of the servers.', 'The flexibility of network cables.', 'The encryption of stored data.'],
        subtopic: 'Cloud concepts',
        difficulty: 'medium',
        rationale: 'Elasticity is the ability to acquire and release resources as demand changes.',
    },
    {
        stem: 'Which service model provides virtual machines, storage, and networking that the customer manages?',
        correct: 'Infrastructure as a Service (IaaS)',
        distractors: ['Platform as a Service (PaaS)', 'Software as a Service (SaaS)', 'Function as a Service (FaaS)'],
        subtopic: 'Service models',
        difficulty: 'medium',
        rationale: 'IaaS gives the customer control over the OS, storage, and networking.',
    },
    {
        stem: 'In the shared responsibility model, who is responsible for security *of* the cloud (the underlying infrastructure)?',
        correct: 'The cloud provider',
        distractors: ['The customer', 'A third-party auditor', 'The end user'],
        subtopic: 'Security',
        difficulty: 'medium',
        rationale: 'The provider secures the infrastructure; the customer secures what they put in the cloud.',
    },
    {
        stem: 'What is a primary benefit of deploying across multiple Availability Zones?',
        correct: 'High availability and fault tolerance',
        distractors: ['Lower storage cost only', 'Faster application coding', 'Free technical support'],
        subtopic: 'Reliability',
        difficulty: 'medium',
        rationale: 'Spreading workloads across zones protects against a single point of failure.',
    },
    {
        stem: 'Which service model delivers ready-to-use applications accessed over the internet?',
        correct: 'Software as a Service (SaaS)',
        distractors: ['Infrastructure as a Service (IaaS)', 'Platform as a Service (PaaS)', 'Desktop as a Service (DaaS)'],
        subtopic: 'Service models',
        difficulty: 'easy',
        rationale: 'SaaS delivers complete applications (e.g., email, CRM) to end users.',
    },
],
security: [
    {
        stem: 'What does the principle of \u201cleast privilege\u201d mean?',
        correct: 'Granting only the permissions required to perform a task.',
        distractors: ['Giving every user administrator rights.', 'Disabling all access for everyone.', 'Sharing a single account across the team.'],
        subtopic: 'Access control',
        difficulty: 'medium',
        rationale: 'Least privilege limits access to the minimum needed, reducing risk.'
    },
    {
        stem: 'Which of the following is an example of multi-factor authentication?',
        correct: 'A password plus a one-time code sent to your phone.',
        distractors: ['Two different passwords.', 'A single longer password.', 'A username only.'],
        subtopic: 'Authentication',
        difficulty: 'easy',
        rationale: 'MFA combines factors from different categories (something you know + something you have).'
    },
    {
        stem: 'Which attack tricks users into revealing credentials through fraudulent emails?',
        correct: 'Phishing',
        distractors: ['DDoS', 'SQL injection', 'Brute force'],
        subtopic: 'Threats',
        difficulty: 'easy',
        rationale: 'Phishing uses deceptive messages to steal sensitive information.'
    },
    {
        stem: 'Encrypting data at rest primarily protects its:',
        correct: 'Confidentiality',
        distractors: ['Availability', 'Latency', 'Bandwidth'],
        subtopic: 'Cryptography',
        difficulty: 'medium',
        rationale: 'Encryption keeps data confidential even if storage is accessed by attackers.'
    },
    {
        stem: 'A firewall primarily controls:',
        correct: 'Network traffic based on defined rules.',
        distractors: ['Physical door access to a building.', 'The temperature of the CPU.', 'The spelling in outgoing email.'],
        subtopic: 'Network security',
        difficulty: 'easy',
        rationale: 'Firewalls filter inbound and outbound traffic according to rules.'
    },
    {
        stem: 'Which is the strongest password practice?',
        correct: 'Using a long, unique passphrase for each account.',
        distractors: ['Reusing one password everywhere.', 'Using \u201cl23456\u201d for convenience.', 'Sharing passwords with coworkers.'],
        subtopic: 'Best practices',
        difficulty: 'easy',
        rationale: 'Long, unique passphrases resist guessing and limit breach impact.'
    },
],
networking: [
    {
        stem: 'Which device forwards data packets between different networks?',
        correct: 'Router',
        distractors: ['Hub', 'Repeater', 'Modem'],
        subtopic: 'Network devices',
        difficulty: 'easy',
        rationale: 'A router routes packets between separate networks based on IP addresses.'
    },
    {
        stem: 'What does the acronym IP stand for in networking?',
        correct: 'Internet Protocol',
        distractors: ['Internal Process', 'Internet Provider', 'Input Path'],
        subtopic: 'Fundamentals',
        difficulty: 'easy',
        rationale: 'IP (Internet Protocol) governs addressing and routing of packets.'
    },
    {
        stem: 'Which port number is commonly used for HTTPS traffic?',
        correct: '443',
        distractors: ['80', '21', '25'],
        subtopic: 'Protocols',
        difficulty: 'medium',
        rationale: 'HTTPS uses TCP port 443; HTTP uses port 80.'
    },
    {
        stem: 'What is the main function of DNS?',
        correct: 'Translating domain names into IP addresses.',
        distractors: ['Encrypting all web traffic.', 'Assigning MAC addresses.', 'Supplying power to switches.'],
        subtopic: 'Protocols',
        difficulty: 'medium',
        rationale: 'DNS resolves human-readable names (e.g., example.com) to IP addresses.'
    },
    {
        stem: 'Which protocol automatically assigns IP addresses to devices on a network?',
        correct: 'DHCP',
        distractors: ['DNS', 'FTP', 'SMTP'],
        subtopic: 'Protocols',
        difficulty: 'medium',
        rationale: 'DHCP (Dynamic Host Configuration Protocol) leases IP addresses automatically.'
    },
    {
        stem: 'How many bits are in an IPv4 address?',
        correct: '32',
        distractors: ['64', '128', '16'],
        subtopic: 'Addressing',
        difficulty: 'easy',
        rationale: 'IPv4 addresses are 32 bits, written as four 8-bit octets.'
    },
],
ai: [
    {
        stem: 'In machine learning, what is \u201ctraining data\u201d used for?',
        correct: 'Teaching a model to recognize patterns.',
        distractors: ['Cooling the servers.', 'Encrypting the model.', 'Rendering the user interface.'],
        subtopic: 'ML fundamentals',
        difficulty: 'easy',
        rationale: 'Models learn patterns from labeled or unlabeled training data.',
    },
    {
        stem: 'Which task is an example of supervised learning?',
        correct: 'Predicting house prices from labeled historical data.',
        distractors: ['Grouping unlabeled customers into clusters.', 'Randomly guessing outcomes.', 'Backing up a database.'],
        subtopic: 'ML types',
        difficulty: 'medium',
        rationale: 'Supervised learning trains on labeled input-output pairs.',
    },
    {
        stem: 'What does \u201coverfitting\u201d describe in a machine learning model?',
        correct: 'The model memorizes training data and generalizes poorly to new data.',
        distractors: ['The model is too small to train.', 'The training data is encrypted.', 'The model runs too quickly.'],
        subtopic: 'Model evaluation',
        difficulty: 'hard',
        rationale: 'Overfitting means high training accuracy but poor performance on unseen data.',
    },
    {
        stem: 'A large language model (LLM) is primarily used to:',
        correct: 'Generate and understand natural-language text.',
        distractors: ['Manage network switches.', 'Cool data-center hardware.', 'Encrypt disk volumes.'],
        subtopic: 'Generative AI',
        difficulty: 'easy',
        rationale: 'LLMs are trained on text to generate and interpret human language.',
    },
    {
        stem: 'Which metric is commonly used to evaluate a classification model?',
        correct: 'Accuracy',
        distractors: ['Disk space', 'Cable length', 'Screen resolution'],
        subtopic: 'Model evaluation',
        difficulty: 'medium',
        rationale: 'Accuracy (correct predictions ÷ total) is a common classification metric.',
    },
    {
        stem: 'What does the abbreviation \u201cNLP\u201d stand for in AI?',
        correct: 'Natural Language Processing',
        distractors: ['Network Layer Protocol', 'Neural Logic Programming', 'New Learning Path'],
        subtopic: 'NLP',
        difficulty: 'easy',
        rationale: 'NLP is the field concerned with computers understanding human language.',
    },
],
};
/**
 * Ordered family matchers (most specific first).
 */
const FAMILY_KEYWORDS = [
    ['filipino', ['filipino']],
    ['cloud', ['cloud']],
    ['security', ['security', 'compliance', 'threat', 'hardening', 'cyber', 'vulnerability']],
    ['networking', ['network', 'ip connectivity', 'ip services', 'content delivery']],
    [
        'ai',
        [
            'machine learning',
            'deep learning',
            'generative',
            'neural',
            'nlp',
            'computer vision',
            'foundation model',
            'artificial intelligence',
            'ml model',
            'ml solution',
            'ml problem',
            'large language',
            'prompt',
            'rag',
            'ai',
            'ai and',
            'ai solution',
            'ai workload',
        ],
    ],
    ['reading', ['reading', 'comprehension', 'listening']],
    ['english', ['english', 'grammar', 'vocabulary', 'verbal', 'language proficiency', 'language', 'writing', 'speaking']],
    ['math', ['math', 'quantitative', 'numerical']],
    ['science', ['science', 'scientific', 'physics', 'chemistry', 'biology']],
    ['reasoning', ['reasoning', 'abstract', 'logical', 'inductive', 'analytical', 'aptitude', 'mental ability', 'perceptual', 'deductive']],
    ['general', ['general information', 'general knowledge', 'general education', 'general', 'history', 'current events', 'social studies']],
];

/**
 * Map a subject key to a curated family, or null when none applies.
 * @param {string} subjectKey
 * @returns {keyof typeof BANK | null}
 */
export function resolveFamily(subjectKey) {
    const key = `${String(subjectKey || '').toLowerCase()}`;
    for (const [family, keywords] of FAMILY_KEYWORDS) {
        if (keywords.some((kw) => key.includes(kw))) return family;
    }
    return null;
}