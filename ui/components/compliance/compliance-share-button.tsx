"use client";

import { Button } from "@heroui/button";
import { Switch } from "@heroui/switch";
import {
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  useDisclosure,
} from "@heroui/modal";
import { Snippet } from "@heroui/snippet";
import { Globe, Share2 } from "lucide-react";
import { useEffect, useState } from "react";

import {
  createComplianceShare,
  getComplianceShareStatus,
  updateComplianceShare,
  type ComplianceShareData,
} from "@/actions/compliances";
import { useToast } from "@/components/ui";

interface ComplianceShareButtonProps {
  scanId: string;
  complianceId: string;
}

export const ComplianceShareButton = ({
  scanId,
  complianceId,
}: ComplianceShareButtonProps) => {
  const { isOpen, onOpen, onClose, onOpenChange } = useDisclosure();
  const { toast } = useToast();
  const [shareData, setShareData] = useState<ComplianceShareData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);

  // Load existing share status on mount
  useEffect(() => {
    const loadShareStatus = async () => {
      const response = await getComplianceShareStatus({ scanId, complianceId });
      if (response?.data && response.data.length > 0) {
        const share = response.data[0];
        setShareData({
          id: share.id,
          scan: share.attributes.scan,
          compliance_id: share.attributes.compliance_id,
          share_token: share.attributes.share_token,
          is_enabled: share.attributes.is_enabled,
          view_count: share.attributes.view_count,
          last_viewed_at: share.attributes.last_viewed_at,
          inserted_at: share.attributes.inserted_at,
          updated_at: share.attributes.updated_at,
          share_url: share.attributes.share_url,
          embed_code: share.attributes.embed_code,
        });
        setIsEnabled(share.attributes.is_enabled);
      }
    };

    loadShareStatus();
  }, [scanId, complianceId]);

  const handleCreateShare = async () => {
    setIsLoading(true);
    try {
      const response = await createComplianceShare({ scanId, complianceId });
      if (response?.data) {
        const share = response.data;
        setShareData({
          id: share.id,
          scan: share.attributes.scan,
          compliance_id: share.attributes.compliance_id,
          share_token: share.attributes.share_token,
          is_enabled: share.attributes.is_enabled,
          view_count: share.attributes.view_count,
          last_viewed_at: share.attributes.last_viewed_at,
          inserted_at: share.attributes.inserted_at,
          updated_at: share.attributes.updated_at,
          share_url: share.attributes.share_url,
          embed_code: share.attributes.embed_code,
        });
        setIsEnabled(true);
        toast({
          title: "Success",
          description: "Public sharing enabled successfully",
        });
        onOpen();
      } else {
        toast({
          title: "Error",
          description: "Failed to enable public sharing",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to enable public sharing",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleShare = async (enabled: boolean) => {
    if (!shareData) return;

    setIsLoading(true);
    try {
      const response = await updateComplianceShare({
        shareId: shareData.id,
        isEnabled: enabled,
      });

      if (response?.data) {
        setIsEnabled(enabled);
        setShareData((prev) =>
          prev ? { ...prev, is_enabled: enabled } : null
        );
        toast({
          title: "Success",
          description: enabled
            ? "Public sharing enabled"
            : "Public sharing disabled",
        });
      } else {
        toast({
          title: "Error",
          description: "Failed to update sharing status",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update sharing status",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = () => {
    if (shareData) {
      onOpen();
    } else {
      handleCreateShare();
    }
  };

  return (
    <>
      <Button
        variant="flat"
        size="sm"
        startContent={<Share2 className="h-4 w-4" />}
        onPress={handleOpenModal}
        isLoading={isLoading}
      >
        Share
      </Button>

      <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="2xl">
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  <span>Public Compliance Sharing</span>
                </div>
              </ModalHeader>
              <ModalBody>
                {shareData && (
                  <div className="flex flex-col gap-6">
                    {/* Toggle Switch */}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">Enable Public Access</p>
                        <p className="text-xs text-default-500">
                          Allow anyone with the link to view this compliance report
                        </p>
                      </div>
                      <Switch
                        isSelected={isEnabled}
                        onValueChange={handleToggleShare}
                        isDisabled={isLoading}
                      />
                    </div>

                    {isEnabled && (
                      <>
                        {/* Public URL */}
                        <div className="flex flex-col gap-2">
                          <p className="text-sm font-medium">Public Link</p>
                          <Snippet
                            symbol=""
                            variant="bordered"
                            className="w-full"
                          >
                            {shareData.share_url}
                          </Snippet>
                        </div>

                        {/* Embed Code */}
                        <div className="flex flex-col gap-2">
                          <p className="text-sm font-medium">Embed Code</p>
                          <p className="text-xs text-default-500 mb-1">
                            Use this code to embed the compliance report on your website
                          </p>
                          <Snippet
                            symbol=""
                            variant="bordered"
                            className="w-full"
                          >
                            {shareData.embed_code}
                          </Snippet>
                        </div>

                        {/* Stats */}
                        <div className="flex flex-col gap-2 rounded-lg border border-default-200 p-4">
                          <p className="text-sm font-medium">Sharing Statistics</p>
                          <div className="flex gap-4 text-sm">
                            <div>
                              <span className="text-default-500">Views: </span>
                              <span className="font-medium">{shareData.view_count}</span>
                            </div>
                            {shareData.last_viewed_at && (
                              <div>
                                <span className="text-default-500">Last viewed: </span>
                                <span className="font-medium">
                                  {new Date(shareData.last_viewed_at).toLocaleDateString()}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Warning */}
                        <div className="rounded-lg bg-warning-50 p-4 dark:bg-warning-900/20">
                          <p className="text-sm text-warning-600 dark:text-warning-500">
                            <strong>Note:</strong> This link provides public access to compliance
                            data. Sensitive resource details are not exposed, but requirement
                            statuses and check results are visible.
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </ModalBody>
              <ModalFooter>
                <Button variant="light" onPress={onClose}>
                  Close
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </>
  );
};
