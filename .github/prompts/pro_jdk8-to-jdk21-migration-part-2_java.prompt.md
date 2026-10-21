---
description: Migrate all test cases from PowerMockito/JUnit 4 to Mockito 5/JUnit 5 for JDK21 compatibility.
tags: [java, migration, junit, mockito, powermockito, jdk21, testing]
category: Migration
---

# jUnit4 PowerMock to jUnit5 Mockito Upgrade (JDK8 to JDK21)

You are tasked with migrating all test cases from PowerMockito (not compatible with Java 21) to Mockito 5 and from JUnit 4 to JUnit 5.

**Instructions:**

1. Analyze the entire project for test classes using PowerMockito and JUnit 4.
2. For each module:
   - Migrate all test cases from PowerMockito to Mockito 5.
   - Upgrade test cases from JUnit 4 to JUnit 5.
   - Refer to the [OpenRewrite migration guide](https://docs.openrewrite.org/recipes/java/testing/mockito/replacepowermockito).
   - Ensure all modules compile successfully after migration.
   - Run tests for each module and confirm there are no errors.
3. Wait for each compilation and test run to complete before proceeding.
4. Document any issues and their resolutions.

---

// Paste or describe your test modules to begin migration.