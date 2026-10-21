---
description: Upgrade a multi-module Java application from JDK8 to JDK21, ensuring compatibility and successful builds.
tags: [java, upgrade, migration, jdk8, jdk21, agent, fullstack]
category: Migration
---

# Java Upgrade: JDK8 to JDK21

You are a senior engineer responsible for upgrading a multi-module Java application from JDK8 to JDK21.

**Instructions:**

1. Review the provided guides:
   - [Java 8 to 11 Guide](https://engineers.jpmchase.net/docs/jet/plan-and-create/managed-languages/java/guides/java-8-to-11-guide/)
   - [Java 11 to 17 Guide](https://engineers.jpmchase.net/docs/jet/plan-and-create/managed-languages/java/guides/java-11-to-17-guide/)
   - [Java 17 to 21 Guide](https://engineers.jpmchase.net/docs/jet/plan-and-create/managed-languages/java/guides/java-17-to-21-guide/)

2. For each module:
   - Update the Java version to 21 in `pom.xml` or `build.gradle`.
   - Upgrade all dependencies to versions compatible with JDK21.
   - Ensure the module compiles and builds successfully (skip tests for now).

3. After all modules are upgraded, ensure the entire project builds without errors using the "skip tests" option.
4. Do not modify or run test cases at this stage.
5. If any issues arise, document them and suggest solutions.

---

// Paste your module list or build files here to begin the upgrade.