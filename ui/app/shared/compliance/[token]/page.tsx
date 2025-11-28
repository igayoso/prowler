import { Spacer } from "@heroui/spacer";
import Image from "next/image";
import { notFound } from "next/navigation";

import { getPublicComplianceData } from "@/actions/compliances";
import {
  ClientAccordionWrapper,
  RequirementsStatusCard,
  TopFailedSectionsCard,
} from "@/components/compliance";
import { getComplianceIcon } from "@/components/icons/compliance/IconCompliance";
import { getComplianceMapper } from "@/lib/compliance/compliance-mapper";

interface PublicCompliancePageProps {
  params: Promise<{ token: string }>;
}

export default async function PublicCompliancePage({
  params,
}: PublicCompliancePageProps) {
  const { token } = await params;

  // Fetch public compliance data
  const complianceData = await getPublicComplianceData(token);

  if (!complianceData) {
    notFound();
  }

  // Get compliance icon
  const logoPath = getComplianceIcon(
    complianceData.framework?.toLowerCase().replace(/ /g, "-")
  );

  // Map requirements to framework structure
  const mapper = getComplianceMapper(complianceData.framework);

  // Transform requirements into hierarchical category structure for SOC2-like frameworks
  // Group requirements by category (first part of ID, e.g., "cc_1_3" -> "CC1.0")
  const categorizedRequirements: any = {};
  
  complianceData.requirements.forEach((req: any) => {
    const parts = req.id.split("_");
    let categoryName = parts[0].toUpperCase();
    if (parts.length > 1 && !isNaN(parseInt(parts[1]))) {
      categoryName += parts[1] + ".0";
    }
    
    if (!categorizedRequirements[categoryName]) {
      categorizedRequirements[categoryName] = {
        name: categoryName,
        requirements: [],
        pass: 0,
        fail: 0,
        manual: 0,
      };
    }
    
    categorizedRequirements[categoryName].requirements.push({
      id: req.id,
      name: req.id,
      description: req.description,
      status: req.status,
      severity: "medium",
      checks_passed: req.checks_passed,
      checks_failed: req.checks_failed,
      manual: 0,
      check_ids: [],
    });
    
    // Aggregate category stats
    if (req.status === "PASS") categorizedRequirements[categoryName].pass++;
    else if (req.status === "FAIL") categorizedRequirements[categoryName].fail++;
    else if (req.status === "MANUAL") categorizedRequirements[categoryName].manual++;
  });

  // Convert to categories array
  const categories = Object.values(categorizedRequirements).map((cat: any) => ({
    name: cat.name,
    pass: cat.pass,
    fail: cat.fail,
    manual: cat.manual,
    controls: cat.requirements.map((req: any) => ({
      label: req.id,
      requirements: [req],
      pass: req.status === "PASS" ? 1 : 0,
      fail: req.status === "FAIL" ? 1 : 0,
      manual: req.status === "MANUAL" ? 1 : 0,
    })),
  }));

  // Use mapper to generate accordion items (with hierarchical structure)
  const accordionItems = mapper.toAccordionItems(
    [
      {
        id: complianceData.compliance_id,
        name: complianceData.framework,
        framework: complianceData.framework,
        version: complianceData.version,
        categories: categories,
        pass: complianceData.requirements_passed,
        fail: complianceData.requirements_failed,
        manual: complianceData.requirements_manual,
      },
    ],
    "" // No scanId for public view - sanitized
  );

  // Calculate top failed sections (simplified for public view)
  // Get categories (first part of requirement ID before underscore or number)
  // and count how many requirements failed per category
  const categoryFailures = complianceData.requirements
    .filter((req: any) => req.status === "FAIL")
    .reduce((acc: any, req: any) => {
      // Extract category from requirement ID (e.g., "cc_7_2" -> "CC7.0")
      const parts = req.id.split("_");
      let category = parts[0].toUpperCase();
      if (parts.length > 1) {
        category += parts[1] + ".0";
      }
      
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {});

  const topFailedSections = Object.entries(categoryFailures)
    .map(([name, count]) => ({
      name,
      total: count as number,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-default-200 bg-white dark:bg-default-50">
        <div className="container mx-auto max-w-7xl px-4 py-6">
          <div className="flex items-start justify-between gap-6">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                {complianceData.framework} - {complianceData.compliance_id}
              </h1>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                {complianceData.description || 
                  `Public compliance assessment for ${complianceData.framework} framework`}
              </p>
              <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
                <div>
                  <span className="font-medium">Framework:</span>{" "}
                  {complianceData.framework}
                </div>
                <div>
                  <span className="font-medium">Version:</span>{" "}
                  {complianceData.version}
                </div>
                <div>
                  <span className="font-medium">Provider:</span>{" "}
                  {complianceData.provider_type.toUpperCase()}
                </div>
                <div>
                  <span className="font-medium">Last Updated:</span>{" "}
                  {new Date(complianceData.scan_completed_at).toLocaleDateString()}
                </div>
              </div>
            </div>
            {logoPath && (
              <div className="hidden shrink-0 sm:block">
                <div className="relative h-24 w-24">
                  <Image
                    src={logoPath}
                    alt={`${complianceData.framework} logo`}
                    fill
                    className="rounded-lg border border-gray-300 bg-white object-contain p-2"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Disclaimer */}
          <div className="mt-6 rounded-lg bg-blue-50 p-4 dark:bg-blue-900/20">
            <p className="text-sm text-blue-800 dark:text-blue-400">
              <strong>Public Compliance Report</strong> - This is a publicly shared
              compliance assessment. Sensitive resource details have been removed for
              security purposes.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-col gap-8">
          {/* Stats Cards */}
          <div className="flex flex-col gap-6 md:flex-row md:items-stretch">
            <RequirementsStatusCard
              pass={complianceData.requirements_passed}
              fail={complianceData.requirements_failed}
              manual={complianceData.requirements_manual}
            />
            <TopFailedSectionsCard sections={topFailedSections} />
          </div>

          <Spacer className="bg-border-neutral-primary h-1 w-full rounded-full" />

          {/* Compliance Requirements Accordion */}
          <ClientAccordionWrapper items={accordionItems} defaultExpandedKeys={[]} />
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-default-200 bg-white py-6 dark:bg-default-50">
        <div className="container mx-auto max-w-7xl px-4 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Powered by{" "}
            <a
              href="https://prowler.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary hover:underline"
            >
              Prowler
            </a>{" "}
            - Open Source Cloud Security
          </p>
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">
            Generated on {new Date(complianceData.scan_completed_at).toLocaleString()}
          </p>
        </div>
      </div>
    </div>
  );
}
