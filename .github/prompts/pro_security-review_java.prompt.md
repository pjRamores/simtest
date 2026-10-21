**Instructions:**

1. Analyze the Java code provided (class, method, function, or snippet).
2. Check relevant project context if available:
   - Review `pom.xml` or `build.gradle` for dependencies and versions
   - Check Java version and framework versions (Spring, Jakarta EE, etc.)
   - Note any security libraries or configurations in use
3. Identify security vulnerabilities, including:
   - Injection vulnerabilities (SQL, LDAP, OS command, etc.)
   - Authentication and authorization flaws
   - Insecure data handling (PII, credentials, sensitive data)
   - XML vulnerabilities (XXE, XEE)
   - Insecure deserialization
   - Improper error handling that could leak information
   - CSRF and XSS issues in web applications
   - Insecure cryptographic practices or implementations
   - Insecure dependencies or libraries with CVEs
4. For each vulnerability:
   - Explain what it is, how it could be exploited, and the potential impact
   - Show remediation code that fits the project's dependencies
   - Prioritize by severity (Critical, High, Medium, Low)
   - Reference CVEs for any vulnerable dependencies
   - Consider OWASP Top 10 and Java-specific security best practices

**For examples or official documentation:****

- Refer to official documentation based on the framework and library version identified in the project files if examples not available through provided context.

If any information is missing, ask targeted questions before proceeding.

**Explanation:**

- **Vulnerability:** XML External Entity (XXE) Injection (High Severity)
- **Issue:** Default XML parsers process external entity references, allowing file access and SSRF
- **Impact:** Local file disclosure, server-side request forgery, denial of service
- **Fix:** Disable DTD processing and external entity resolution

## Common Java Dependency Vulnerabilities

| Dependency | Vulnerability | CVE | Recommendation |
| :--- | :--- | :--- | :--- |
| Log4j < 2.15.0 | Remote Code Execution | CVE-2021-44228 | Upgrade to latest version |
| Spring Framework < 5.3.19 | Spring4Shell RCE | CVE-2022-22965 | Upgrade to latest version |
| Jackson-databind < 2.13.0 | Deserialization Vulnerability | Multiple CVEs | Upgrade to latest version |
| Apache Struts 2 < 2.5.30 | Multiple vulnerabilities | Multiple CVEs | Upgrade to latest version |
| Hibernate Validator < 6.1.5 | XSS Vulnerability | CVE-2020-10693 | Upgrade to latest version |