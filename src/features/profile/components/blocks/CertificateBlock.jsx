import { useState } from "react";
import { Award, Download } from "lucide-react";
import api from "@/api/api";

export default function CertificateBlock({ certificates = [] }) {
    const [downloadingId, setDownloadingId] = useState(null);
    const [downloadError, setDownloadError] = useState("");

    const handleDownload = async (certificate) => {
        if (!certificate?.pdfUrl) return;

        try {
            setDownloadingId(certificate.id);
            setDownloadError("");

            const response = await api.get(certificate.pdfUrl, {
                responseType: "blob",
            });
            const downloadUrl = URL.createObjectURL(response.data);
            const link = document.createElement("a");
            link.href = downloadUrl;
            link.download =
                certificate.originalFilename ||
                `certificaat-${certificate.certificateNumber || certificate.id}.pdf`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(downloadUrl);
        } catch (error) {
            console.error("Certificaat downloaden mislukt:", error);
            setDownloadError("Het certificaat kon niet worden gedownload.");
        } finally {
            setDownloadingId(null);
        }
    };

    return (
        <section className="profile-card">
            <div className="profile-card__header">
                <h2>
                    <Award aria-hidden="true" />
                    Mijn certificaten
                </h2>
            </div>

            {certificates.length === 0 ? (
                <p>Er zijn momenteel geen certificaten beschikbaar.</p>
            ) : (
                <div className="profile-list">
                    {certificates.map((certificate) => (
                        <article
                            key={certificate.id || certificate.certificateNumber}
                            className="profile-list-item"
                        >
                            <div>
                                <p className="profile-list-item__title">
                                    {certificate.trainingType || "-"}
                                </p>
                                <p>
                                    {certificate.certificationProvider === "NIBHV"
                                        ? "NIBHV-certificaat"
                                        : "Eigen certificering"}
                                </p>
                                <p>Geldig tot: {certificate.validUntil || "-"}</p>
                            </div>
                            {certificate.pdfUrl && (
                                <button
                                    type="button"
                                    className="profile-list-item__action"
                                    onClick={() => handleDownload(certificate)}
                                    disabled={downloadingId === certificate.id}
                                >
                                    <Download aria-hidden="true" />
                                    {downloadingId === certificate.id
                                        ? "Downloaden..."
                                        : "Certificaat downloaden"}
                                </button>
                            )}
                        </article>
                    ))}
                </div>
            )}
            {downloadError && <p className="profile-card__error">{downloadError}</p>}
        </section>
    );
}
