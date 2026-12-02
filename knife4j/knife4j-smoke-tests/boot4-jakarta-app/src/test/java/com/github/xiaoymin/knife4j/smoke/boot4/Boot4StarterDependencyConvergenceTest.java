/*
 * Copyright © 2017-2023 Knife4j(xiaoymin@foxmail.com)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */


package com.github.xiaoymin.knife4j.smoke.boot4;

import io.swagger.v3.core.util.PrimitiveType;
import io.swagger.v3.oas.models.media.DurationSchema;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.media.TimeLocalSchema;
import jakarta.validation.Validation;
import org.junit.Assert;
import org.junit.Test;
import org.springdoc.core.utils.SpringDocUtils;
import org.springframework.boot.SpringBootVersion;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;

import javax.xml.parsers.DocumentBuilderFactory;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.Set;

/** Regression for #1113: Boot4 starters must align springdoc/Swagger and avoid transitive downgrades. */
public class Boot4StarterDependencyConvergenceTest {

    @Test
    public void shouldUseAlignedBoot4SpringdocSwaggerAndJakartaValidationRuntime() {
        Assert.assertEquals(System.getProperty("knife4j.expected.boot4.version", "4.1.3"),
                SpringBootVersion.getVersion());
        Assert.assertEquals("3.1.1", SpringDocUtils.class.getPackage().getImplementationVersion());

        Schema<?> durationSchema = PrimitiveType.fromType(Duration.class).createProperty();
        Assert.assertTrue("swagger-core-jakarta and swagger-models-jakarta must align on 2.2.55 DurationSchema",
                durationSchema instanceof DurationSchema);

        Schema<?> localTimeSchema = PrimitiveType.fromType(LocalTime.class).createProperty();
        Assert.assertTrue("swagger-core-jakarta and swagger-models-jakarta must align on 2.2.55 TimeLocalSchema",
                localTimeSchema instanceof TimeLocalSchema);

        Assert.assertNotNull("Jakarta Validation 3.1 schema must remain on classpath without EE 9 3.0.2 downgrade",
                Validation.class.getClassLoader().getResource("validation-configuration-3.1.xsd"));
    }

    @Test
    public void boot4StarterPomsMustExcludeConflictingTransitiveArtifacts() throws Exception {
        Path rootPom = resolveRootPom();
        assertRootProperty(rootPom, "knife4j-spring-boot4.version", "4.1.3");
        assertRootProperty(rootPom, "knife4j-springdoc-openapi-boot4.version", "3.1.1");
        assertRootProperty(rootPom, "knife4j-swagger-models-v3-boot4.version", "2.2.55");

        Path webmvcStarterPom = resolveRepoPom("knife4j-openapi3-boot4-spring-boot-starter");
        assertDependencyExclusions(webmvcStarterPom,
                "com.fasterxml.jackson.dataformat", "jackson-dataformat-yaml",
                "org.yaml:snakeyaml");
        assertDependencyExclusions(webmvcStarterPom,
                "org.springdoc", "springdoc-openapi-starter-webmvc-ui",
                "io.swagger.core.v3:swagger-core-jakarta",
                "org.apache.commons:commons-lang3");
        assertDependencyExclusions(webmvcStarterPom,
                "io.swagger.core.v3", "swagger-core-jakarta",
                "jakarta.validation:jakarta.validation-api",
                "org.apache.commons:commons-lang3",
                "com.fasterxml.jackson.core:jackson-databind",
                "com.fasterxml.jackson.dataformat:jackson-dataformat-yaml",
                "com.fasterxml.jackson.datatype:jackson-datatype-jsr310");

        Path aggregationStarterPom = resolveRepoPom("knife4j-aggregation-boot4-spring-boot-starter");
        assertDependencyExclusions(aggregationStarterPom,
                "com.baizhukui", "knife4j-aggregation-jakarta-spring-boot-starter",
                "org.springdoc:springdoc-openapi-starter-webmvc-ui",
                "commons-logging:commons-logging");
        assertDependencyExclusions(aggregationStarterPom,
                "com.fasterxml.jackson.dataformat", "jackson-dataformat-yaml",
                "org.yaml:snakeyaml");
        assertDependencyExclusions(aggregationStarterPom,
                "org.springdoc", "springdoc-openapi-starter-webmvc-ui",
                "io.swagger.core.v3:swagger-core-jakarta",
                "org.apache.commons:commons-lang3");
        assertDependencyExclusions(aggregationStarterPom,
                "io.swagger.core.v3", "swagger-core-jakarta",
                "jakarta.validation:jakarta.validation-api",
                "org.apache.commons:commons-lang3",
                "com.fasterxml.jackson.core:jackson-databind",
                "com.fasterxml.jackson.dataformat:jackson-dataformat-yaml",
                "com.fasterxml.jackson.datatype:jackson-datatype-jsr310");
    }

    private static Path resolveRootPom() {
        Path candidate = Paths.get("..", "..", "pom.xml").normalize();
        if (Files.isRegularFile(candidate)) {
            return candidate;
        }
        Path fromRepoRoot = Paths.get("knife4j", "pom.xml").normalize();
        Assert.assertTrue("Root POM not found", Files.isRegularFile(fromRepoRoot));
        return fromRepoRoot;
    }

    private static Path resolveRepoPom(String moduleName) {
        Path candidate = Paths.get("..", "..", moduleName, "pom.xml").normalize();
        if (Files.isRegularFile(candidate)) {
            return candidate;
        }
        Path fromRepoRoot = Paths.get("knife4j", moduleName, "pom.xml").normalize();
        Assert.assertTrue("Starter POM not found for " + moduleName, Files.isRegularFile(fromRepoRoot));
        return fromRepoRoot;
    }

    private static void assertRootProperty(Path rootPomPath, String propertyName, String expectedValue) throws Exception {
        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        Document doc = factory.newDocumentBuilder().parse(rootPomPath.toFile());
        Element propertiesElement = firstDirectChild(doc.getDocumentElement(), "properties");
        Assert.assertNotNull("Missing <properties> in " + rootPomPath, propertiesElement);
        Assert.assertEquals(expectedValue, childText(propertiesElement, propertyName));
    }

    private static void assertDependencyExclusions(
                                                   Path pomPath, String groupId, String artifactId, String... expectedExclusions) throws Exception {
        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        Document doc = factory.newDocumentBuilder().parse(pomPath.toFile());
        Element dependenciesElement = firstDirectChild(doc.getDocumentElement(), "dependencies");
        Assert.assertNotNull("Missing <dependencies> in " + pomPath, dependenciesElement);

        NodeList children = dependenciesElement.getChildNodes();
        Element matched = null;
        for (int i = 0; i < children.getLength(); i++) {
            if (!(children.item(i) instanceof Element)) {
                continue;
            }
            Element dep = (Element) children.item(i);
            if (!"dependency".equals(dep.getTagName())) {
                continue;
            }
            if (groupId.equals(childText(dep, "groupId")) && artifactId.equals(childText(dep, "artifactId"))) {
                matched = dep;
                break;
            }
        }
        Assert.assertNotNull("Missing direct dependency " + groupId + ":" + artifactId + " in " + pomPath, matched);

        Set<String> actual = new HashSet<>();
        Element exclusionsElement = firstDirectChild(matched, "exclusions");
        if (exclusionsElement != null) {
            NodeList exclusionNodes = exclusionsElement.getElementsByTagName("exclusion");
            for (int i = 0; i < exclusionNodes.getLength(); i++) {
                Element ex = (Element) exclusionNodes.item(i);
                actual.add(childText(ex, "groupId") + ":" + childText(ex, "artifactId"));
            }
        }
        for (String expected : expectedExclusions) {
            Assert.assertTrue(
                    pomPath + " dependency " + groupId + ":" + artifactId + " must exclude " + expected + ", actual=" + actual,
                    actual.contains(expected));
        }
    }

    private static Element firstDirectChild(Element parent, String tagName) {
        NodeList children = parent.getChildNodes();
        for (int i = 0; i < children.getLength(); i++) {
            if (children.item(i) instanceof Element && tagName.equals(((Element) children.item(i)).getTagName())) {
                return (Element) children.item(i);
            }
        }
        return null;
    }

    private static String childText(Element parent, String tagName) {
        Element child = firstDirectChild(parent, tagName);
        return child == null ? "" : child.getTextContent().trim();
    }
}
