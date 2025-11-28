"use server";

import { getApiBaseUrl, getAuthHeaders } from "@/lib";
import { handleApiResponse } from "@/lib/server-actions-helper";

export interface ComplianceShareData {
  id: string;
  scan: string;
  compliance_id: string;
  share_token: string;
  is_enabled: boolean;
  view_count: number;
  last_viewed_at: string | null;
  inserted_at: string;
  updated_at: string;
  share_url: string;
  embed_code: string;
}

export interface CreateComplianceShareParams {
  scanId: string;
  complianceId: string;
}

export interface UpdateComplianceShareParams {
  shareId: string;
  isEnabled: boolean;
}

/**
 * Create a new compliance share or get existing share
 */
export const createComplianceShare = async ({
  scanId,
  complianceId,
}: CreateComplianceShareParams) => {
  const headers = await getAuthHeaders({ contentType: true });

  try {
    // First check if a share already exists
    const existing = await getComplianceShareStatus({ scanId, complianceId });
    if (existing?.data?.[0]) {
      // Share already exists, return it
      return existing;
    }

    // Create new share
    const response = await fetch(`${getApiBaseUrl()}/compliance-shares`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        data: {
          type: "compliance-shares",
          attributes: {
            compliance_id: complianceId,
            is_enabled: true,
          },
          relationships: {
            scan: {
              data: {
                type: "scans",
                id: scanId,
              },
            },
          },
        },
      }),
    });

    return handleApiResponse(response);
  } catch (error) {
    console.error("Error creating compliance share:", error);
    return undefined;
  }
};

/**
 * Get compliance share status for a specific scan and compliance
 */
export const getComplianceShareStatus = async ({
  scanId,
  complianceId,
}: {
  scanId: string;
  complianceId: string;
}) => {
  const headers = await getAuthHeaders({ contentType: false });

  try {
    const url = new URL(`${getApiBaseUrl()}/compliance-shares`);
    url.searchParams.append("filter[scan_id]", scanId);
    url.searchParams.append("filter[compliance_id]", complianceId);

    const response = await fetch(url.toString(), {
      headers,
    });

    return handleApiResponse(response);
  } catch (error) {
    console.error("Error fetching compliance share status:", error);
    return undefined;
  }
};

/**
 * Update compliance share (toggle enabled status)
 */
export const updateComplianceShare = async ({
  shareId,
  isEnabled,
}: UpdateComplianceShareParams) => {
  const headers = await getAuthHeaders({ contentType: true });

  try {
    const response = await fetch(`${getApiBaseUrl()}/compliance-shares/${shareId}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        data: {
          type: "compliance-shares",
          id: shareId,
          attributes: {
            is_enabled: isEnabled,
          },
        },
      }),
    });

    return handleApiResponse(response);
  } catch (error) {
    console.error("Error updating compliance share:", error);
    return undefined;
  }
};

/**
 * Delete a compliance share
 */
export const deleteComplianceShare = async (shareId: string) => {
  const headers = await getAuthHeaders({ contentType: false });

  try {
    const response = await fetch(`${getApiBaseUrl()}/compliance-shares/${shareId}`, {
      method: "DELETE",
      headers,
    });

    if (response.ok) {
      return { success: true };
    }

    return { success: false };
  } catch (error) {
    console.error("Error deleting compliance share:", error);
    return { success: false };
  }
};

/**
 * Get public compliance data (no authentication required)
 */
export const getPublicComplianceData = async (shareToken: string) => {
  try {
    const response = await fetch(
      `${getApiBaseUrl()}/public/compliance/${shareToken}`,
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      return undefined;
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching public compliance data:", error);
    return undefined;
  }
};
