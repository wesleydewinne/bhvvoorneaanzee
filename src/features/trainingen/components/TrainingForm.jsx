import { useEffect, useMemo, useState } from "react";
import {
    Building2,
    CalendarDays,
    CheckCircle2,
    Clock,
    GraduationCap,
    Plus,
    Save,
    ShieldCheck,
    UserRound,
    Award,
} from "lucide-react";
import locationService from "@/features/locations/services/locationService.js";
import userService from "@/features/user-management/services/userService.js";
import {
    getFullName,
    getRolesArray,
} from "@/features/user-management/helpers/userFormatters.js";
import LocationSearchSelect from "./LocationSearchSelect.jsx";
import {
    buildCreateTrainingPayload,
    buildUpdateTrainingPayload,
    CATEGORY_OPTIONS,
    getTrainingDayCount,
    getTrainingTypeOptionsByCategory,
} from "../helpers/trainingHelpers.js";

function resolveCategoryFromTrainingType(trainingType, fallbackCategory = "BHV") {
    if (!trainingType) return fallbackCategory;

    if (trainingType.startsWith("BHV_PLOEGLEIDER")) {
        return "PLOEGLEIDER";
    }

    if (trainingType.startsWith("BHV_")) {
        return "BHV";
    }

    if (trainingType.startsWith("EHBO_")) {
        return "EHBO";
    }

    if (trainingType.startsWith("EVACUATION_")) {
        return "ONTRUIMING";
    }

    if (trainingType.startsWith("WORKSHOP_")) {
        return "WORKSHOP";
    }

    return fallbackCategory;
}

function getDefaultTrainingType(category) {
    return getTrainingTypeOptionsByCategory(category)[0]?.value || "";
}

const defaultCategory = "BHV";
const defaultTrainingType = getDefaultTrainingType(defaultCategory);

const defaultFormData = {
    companyId: "",
    category: defaultCategory,
    trainingType: defaultTrainingType,
    variant: defaultTrainingType,
    evacuationPhase: "",
    workshopType: "",
    courseDate: "",
    startTime: "",
    endTime: "",
    secondCourseDate: "",
    secondStartTime: "",
    secondEndTime: "",
    thirdCourseDate: "",
    thirdStartTime: "",
    thirdEndTime: "",
    locationId: "",
    trainerId: "",
    adminOverrideAllowed: false,
    certificationProvider: "INTERNAL",
    evaluationDeliveryPreference: "AFTER_EMAIL",

    competencyFirstAidEmergency: true,
    competencyFirstAidNonEmergency: true,
    competencyFireFighting: true,
    competencyEvacuation: true,
};

function TrainingForm({
                          initialValues = null,
                          mode = "create",
                          onSubmit,
                          loading = false,
                          error = "",
                      }) {
    const [formData, setFormData] = useState(defaultFormData);
    const [locations, setLocations] = useState([]);
    const [locationsLoading, setLocationsLoading] = useState(true);
    const [locationsError, setLocationsError] = useState("");
    const [trainers, setTrainers] = useState([]);
    const [trainersLoading, setTrainersLoading] = useState(true);
    const [trainersError, setTrainersError] = useState("");

    useEffect(() => {
        if (!initialValues) {
            setFormData(defaultFormData);
            return;
        }

        const initialTrainingType = initialValues.trainingType || "";
        const initialCategory = resolveCategoryFromTrainingType(
            initialTrainingType,
            initialValues.category || "BHV"
        );

        setFormData({
            companyId: initialValues.companyId ? String(initialValues.companyId) : "",
            category: initialCategory,
            trainingType: initialTrainingType || getDefaultTrainingType(initialCategory),

            variant:
                initialCategory === "BHV" ||
                initialCategory === "PLOEGLEIDER" ||
                initialCategory === "EHBO"
                    ? initialTrainingType || getDefaultTrainingType(initialCategory)
                    : "",

            evacuationPhase:
                initialCategory === "ONTRUIMING"
                    ? initialTrainingType || getDefaultTrainingType(initialCategory)
                    : "",

            workshopType:
                initialCategory === "WORKSHOP"
                    ? initialTrainingType || getDefaultTrainingType(initialCategory)
                    : "",

            courseDate: initialValues.courseDate || "",
            startTime: initialValues.startTime ? initialValues.startTime.slice(0, 5) : "",
            endTime: initialValues.endTime ? initialValues.endTime.slice(0, 5) : "",
            secondCourseDate: initialValues.secondCourseDate || "",
            secondStartTime: initialValues.secondStartTime ? initialValues.secondStartTime.slice(0, 5) : "",
            secondEndTime: initialValues.secondEndTime ? initialValues.secondEndTime.slice(0, 5) : "",
            thirdCourseDate: initialValues.thirdCourseDate || "",
            thirdStartTime: initialValues.thirdStartTime ? initialValues.thirdStartTime.slice(0, 5) : "",
            thirdEndTime: initialValues.thirdEndTime ? initialValues.thirdEndTime.slice(0, 5) : "",
            locationId: initialValues.locationId ? String(initialValues.locationId) : "",
            trainerId: initialValues.trainerId ? String(initialValues.trainerId) : "",
            adminOverrideAllowed: Boolean(initialValues.adminOverrideAllowed),
            certificationProvider: initialValues.certificationProvider || "INTERNAL",
            evaluationDeliveryPreference: initialValues.evaluationDeliveryPreference || "AFTER_EMAIL",

            competencyFirstAidEmergency: Boolean(initialValues.competencyFirstAidEmergency),
            competencyFirstAidNonEmergency: Boolean(initialValues.competencyFirstAidNonEmergency),
            competencyFireFighting: Boolean(initialValues.competencyFireFighting),
            competencyEvacuation: Boolean(initialValues.competencyEvacuation),
        });
    }, [initialValues]);

    useEffect(() => {
        const loadLocations = async () => {
            try {
                setLocationsLoading(true);
                setLocationsError("");

                const data = await locationService.getAll();
                setLocations(Array.isArray(data) ? data : []);
            } catch (err) {
                console.error("Fout bij ophalen locaties:", err);

                const backendMessage =
                    err?.response?.data?.message ||
                    err?.response?.data?.error ||
                    (typeof err?.response?.data === "string" ? err.response.data : null);

                setLocationsError(
                    backendMessage || err?.message || "Kon locaties niet ophalen."
                );
                setLocations([]);
            } finally {
                setLocationsLoading(false);
            }
        };

        loadLocations();
    }, []);

    useEffect(() => {
        if (mode !== "edit") {
            setTrainersLoading(false);
            return;
        }

        const loadTrainers = async () => {
            try {
                setTrainersLoading(true);
                setTrainersError("");

                const data = await userService.getAll();
                const users = Array.isArray(data) ? data : [];
                setTrainers(
                    users
                        .filter((user) => getRolesArray(user).includes("ROLE_TRAINER"))
                        .sort((left, right) =>
                            getFullName(left).localeCompare(getFullName(right), "nl")
                        )
                );
            } catch (err) {
                console.error("Fout bij ophalen trainers:", err);
                setTrainersError(err?.message || "Kon trainers niet ophalen.");
                setTrainers([]);
            } finally {
                setTrainersLoading(false);
            }
        };

        loadTrainers();
    }, [mode]);

    const selectedLocation = useMemo(() => {
        if (!formData.locationId) {
            return null;
        }

        return (
            locations.find(
                (location) => String(location.id) === String(formData.locationId)
            ) || null
        );
    }, [locations, formData.locationId]);

    const linkedCompanies = useMemo(() => {
        if (!selectedLocation || !Array.isArray(selectedLocation.companies)) {
            return [];
        }

        return selectedLocation.companies;
    }, [selectedLocation]);

    useEffect(() => {
        if (!selectedLocation) {
            setFormData((prev) => ({
                ...prev,
                companyId: "",
            }));
            return;
        }

        if (linkedCompanies.length === 1) {
            setFormData((prev) => ({
                ...prev,
                companyId: String(linkedCompanies[0].id),
            }));
            return;
        }

        const selectedCompanyStillExists = linkedCompanies.some(
            (company) => String(company.id) === String(formData.companyId)
        );

        if (!selectedCompanyStillExists) {
            setFormData((prev) => ({
                ...prev,
                companyId: "",
            }));
        }
    }, [selectedLocation, linkedCompanies, formData.companyId]);

    const trainingTypeOptions = useMemo(() => {
        return getTrainingTypeOptionsByCategory(formData.category);
    }, [formData.category]);

    const selectedTrainingTypeValue = useMemo(() => {
        if (
            formData.category === "BHV" ||
            formData.category === "PLOEGLEIDER" ||
            formData.category === "EHBO"
        ) {
            return formData.variant;
        }

        if (formData.category === "ONTRUIMING") {
            return formData.evacuationPhase;
        }

        if (formData.category === "WORKSHOP") {
            return formData.workshopType;
        }

        return formData.trainingType;
    }, [
        formData.category,
        formData.variant,
        formData.evacuationPhase,
        formData.workshopType,
        formData.trainingType,
    ]);

    const getTrainingTypeLabel = () => {
        if (formData.category === "ONTRUIMING") {
            return "Fase ontruiming";
        }

        if (formData.category === "WORKSHOP") {
            return "Workshop type";
        }

        return "Trainingstype";
    };

    const trainingDayCount = getTrainingDayCount(selectedTrainingTypeValue);

    const handleChange = (event) => {
        const { name, value, type, checked } = event.target;

        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleCategoryChange = (event) => {
        const nextCategory = event.target.value;
        const nextTrainingType = getDefaultTrainingType(nextCategory);

        setFormData((prev) => ({
            ...prev,
            category: nextCategory,
            trainingType: nextTrainingType,
            variant:
                nextCategory === "BHV" ||
                nextCategory === "PLOEGLEIDER" ||
                nextCategory === "EHBO"
                    ? nextTrainingType
                    : "",
            evacuationPhase:
                nextCategory === "ONTRUIMING" ? nextTrainingType : "",
            workshopType:
                nextCategory === "WORKSHOP" ? nextTrainingType : "",
        }));
    };

    const handleTrainingTypeChange = (event) => {
        const nextTrainingType = event.target.value;

        setFormData((prev) => ({
            ...prev,
            trainingType: nextTrainingType,

            variant:
                prev.category === "BHV" ||
                prev.category === "PLOEGLEIDER" ||
                prev.category === "EHBO"
                    ? nextTrainingType
                    : "",

            evacuationPhase:
                prev.category === "ONTRUIMING" ? nextTrainingType : "",

            workshopType:
                prev.category === "WORKSHOP" ? nextTrainingType : "",
        }));
    };

    const handleLocationChange = (locationId) => {
        setFormData((prev) => ({
            ...prev,
            locationId,
            companyId: "",
        }));
    };

    const handleSelectLocation = (location) => {
        const companies = Array.isArray(location?.companies) ? location.companies : [];

        setFormData((prev) => ({
            ...prev,
            locationId: location?.id ? String(location.id) : "",
            companyId: companies.length === 1 ? String(companies[0].id) : "",
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const payload =
            mode === "edit"
                ? buildUpdateTrainingPayload(formData)
                : buildCreateTrainingPayload(formData);

        onSubmit?.(payload);
    };

    return (
        <form className="training-form" onSubmit={handleSubmit}>
            {error && <p className="training-form__error">{error}</p>}

            <div className="training-form__grid">
                <section className="training-form__block training-form__block--training">
                    <div className="training-form__block-header">
                        <Award aria-hidden="true" />
                        <div>
                            <h3>Training</h3>
                            <p>Kies de soort training en de bijbehorende opleiding.</p>
                        </div>
                    </div>
                    <div className="training-form__block-grid training-form__block-grid--two">
                <div className="training-form__field training-form__field--half">
                    <label htmlFor="category">
                        <ShieldCheck aria-hidden="true" />
                        Categorie
                    </label>
                    <select
                        id="category"
                        name="category"
                        value={formData.category}
                        onChange={handleCategoryChange}
                        disabled={mode === "edit"}
                    >
                        {CATEGORY_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="training-form__field training-form__field--half">
                    <label htmlFor="trainingType">
                        <GraduationCap aria-hidden="true" />
                        {getTrainingTypeLabel()}
                    </label>
                    <select
                        id="trainingType"
                        name="trainingType"
                        value={selectedTrainingTypeValue}
                        onChange={handleTrainingTypeChange}
                        disabled={mode === "edit"}
                        required
                    >
                        <option value="">Kies trainingstype</option>

                        {trainingTypeOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>

                    </div>
                </section>

                <section className="training-form__block training-form__block--schedule">
                    <div className="training-form__block-header">
                        <CalendarDays aria-hidden="true" />
                        <div>
                            <h3>Data en tijden</h3>
                            <p>Plan één, twee of drie trainingsdagen met compacte velden.</p>
                        </div>
                    </div>
                    <div className="training-form__schedule-grid">
                <div className="training-form__field training-form__field--third training-form__field--schedule">
                    <label htmlFor="courseDate">
                        <CalendarDays aria-hidden="true" />
                        {trainingDayCount > 1 ? "Datum dag 1" : "Datum"}
                    </label>
                    <input
                        id="courseDate"
                        name="courseDate"
                        type="date"
                        className="training-form__schedule-input"
                        value={formData.courseDate}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div className="training-form__field training-form__field--third training-form__field--schedule">
                    <label htmlFor="startTime">
                        <Clock aria-hidden="true" />
                        {trainingDayCount > 1 ? "Starttijd dag 1" : "Starttijd"}
                    </label>
                    <input
                        id="startTime"
                        name="startTime"
                        type="time"
                        className="training-form__schedule-input"
                        value={formData.startTime}
                        onChange={handleChange}
                    />
                </div>

                <div className="training-form__field training-form__field--third training-form__field--schedule">
                    <label htmlFor="endTime">
                        <Clock aria-hidden="true" />
                        {trainingDayCount > 1 ? "Eindtijd dag 1" : "Eindtijd"}
                    </label>
                    <input
                        id="endTime"
                        name="endTime"
                        type="time"
                        className="training-form__schedule-input"
                        value={formData.endTime}
                        onChange={handleChange}
                    />
                </div>

                {trainingDayCount >= 2 && (
                    <>
                        <ScheduleField icon="date" label="Datum dag 2" name="secondCourseDate" type="date" value={formData.secondCourseDate} onChange={handleChange} min={formData.courseDate || undefined} required />
                        <ScheduleField label="Starttijd dag 2" name="secondStartTime" type="time" value={formData.secondStartTime} onChange={handleChange} required />
                        <ScheduleField label="Eindtijd dag 2" name="secondEndTime" type="time" value={formData.secondEndTime} onChange={handleChange} required />
                    </>
                )}

                {trainingDayCount >= 3 && (
                    <>
                        <ScheduleField icon="date" label="Datum dag 3" name="thirdCourseDate" type="date" value={formData.thirdCourseDate} onChange={handleChange} min={formData.secondCourseDate || formData.courseDate || undefined} required />
                        <ScheduleField label="Starttijd dag 3" name="thirdStartTime" type="time" value={formData.thirdStartTime} onChange={handleChange} required />
                        <ScheduleField label="Eindtijd dag 3" name="thirdEndTime" type="time" value={formData.thirdEndTime} onChange={handleChange} required />
                    </>
                )}

                    </div>
                </section>

                <section className="training-form__block training-form__block--location">
                    <div className="training-form__block-header">
                        <Building2 aria-hidden="true" />
                        <div>
                            <h3>Locatie en bedrijf</h3>
                            <p>Koppel de training aan de juiste locatie en organisatie.</p>
                        </div>
                    </div>
                    <div className="training-form__block-grid training-form__block-grid--two">
                <LocationSearchSelect
                    className="training-form__field--half"
                    locations={locations}
                    value={formData.locationId}
                    onChange={handleLocationChange}
                    onSelectLocation={handleSelectLocation}
                    required
                    disabled={loading || locationsLoading}
                    error={locationsError}
                />

                <div className="training-form__field training-form__field--half">
                    <label htmlFor="companyId">
                        <Building2 aria-hidden="true" />
                        Bedrijf
                    </label>

                    <select
                        id="companyId"
                        name="companyId"
                        value={formData.companyId}
                        onChange={handleChange}
                        required
                        disabled={
                            loading ||
                            locationsLoading ||
                            !selectedLocation ||
                            linkedCompanies.length === 0
                        }
                    >
                        <option value="">
                            {!selectedLocation
                                ? "Kies eerst een locatie"
                                : linkedCompanies.length === 0
                                    ? "Geen bedrijven gekoppeld"
                                    : "Kies bedrijf"}
                        </option>

                        {linkedCompanies.map((company) => (
                            <option key={company.id} value={String(company.id)}>
                                {company.name}
                            </option>
                        ))}
                    </select>

                    {selectedLocation && linkedCompanies.length === 1 && (
                        <small className="training-form__hint">
                            Automatisch gekozen: {linkedCompanies[0].name}
                        </small>
                    )}

                    {selectedLocation && linkedCompanies.length > 1 && (
                        <small className="training-form__hint">
                            Deze locatie heeft meerdere bedrijven. Kies het juiste bedrijf.
                        </small>
                    )}

                    {selectedLocation && linkedCompanies.length === 0 && (
                        <small className="training-form__field-error">
                            Deze locatie heeft nog geen gekoppeld bedrijf. Koppel eerst een
                            bedrijf aan deze locatie.
                        </small>
                    )}
                </div>

                {mode === "edit" && (
                <div className="training-form__field training-form__field--half">
                    <label htmlFor="trainerId">
                        <UserRound aria-hidden="true" />
                        Trainer
                    </label>
                    <select
                        id="trainerId"
                        name="trainerId"
                        value={formData.trainerId}
                        onChange={handleChange}
                        disabled={loading || trainersLoading}
                    >
                        <option value="">
                            {trainersLoading ? "Trainers laden..." : "Geen trainer geselecteerd"}
                        </option>
                        {trainers.map((trainer) => (
                            <option key={trainer.id} value={String(trainer.id)}>
                                {getFullName(trainer)}
                            </option>
                        ))}
                    </select>
                    {trainersError ? (
                        <small className="training-form__field-error">{trainersError}</small>
                    ) : (
                        <small className="training-form__hint">Trainer mag leeg blijven.</small>
                    )}
                </div>
                )}

                    </div>
                </section>

                <section className="training-form__block training-form__block--evaluation">
                    <div className="training-form__block-header">
                        <ShieldCheck aria-hidden="true" />
                        <div>
                            <h3>Evaluatie</h3>
                            <p>Kies wanneer deelnemers de evaluatie ontvangen.</p>
                        </div>
                    </div>
                    <div className="training-form__block-grid">
                <div className="training-form__field training-form__field--half">
                    <label htmlFor="evaluationDeliveryPreference">
                        <ShieldCheck aria-hidden="true" />
                        Evaluatie na afloop
                    </label>
                    <select
                        id="evaluationDeliveryPreference"
                        name="evaluationDeliveryPreference"
                        value={formData.evaluationDeliveryPreference}
                        onChange={handleChange}
                        disabled={loading}
                    >
                        <option value="DIRECT_ON_LOCATION">Direct op locatie</option>
                        <option value="AFTER_EMAIL">Achteraf per e-mail</option>
                        <option value="DIRECT_AND_EMAIL">Direct én per e-mail</option>
                    </select>
                    <small className="training-form__hint">
                        Bepaal hoe deelnemers de evaluatie ontvangen na deze training.
                    </small>
                </div>

                    </div>
                </section>

                <section className="training-form__block training-form__block--certification">
                    <div className="training-form__block-header">
                        <Award aria-hidden="true" />
                        <div>
                            <h3>Certificering</h3>
                            <p>Kies NIBHV of eigen certificering en bepaal de onderdelen.</p>
                        </div>
                    </div>
                    <div className="training-form__block-grid">
                        <div className="training-form__field">
                            <label htmlFor="certificationProvider">
                                <Award aria-hidden="true" />
                                Certificaat
                            </label>
                            <select
                                id="certificationProvider"
                                name="certificationProvider"
                                value={formData.certificationProvider}
                                onChange={handleChange}
                                disabled={loading}
                            >
                                <option value="NIBHV">NIBHV</option>
                                <option value="INTERNAL">Eigen certificering</option>
                            </select>
                            <small className="training-form__hint">
                                Bij NIBHV kan later per cursist het certificaat worden toegevoegd en gedownload.
                            </small>
                        </div>

                {formData.category === "BHV" && (
                    <>
                <div className="training-form__field training-form__field--checkbox">
                    <label htmlFor="competencyFirstAidEmergency">
                        <input
                            id="competencyFirstAidEmergency"
                            name="competencyFirstAidEmergency"
                            type="checkbox"
                            checked={formData.competencyFirstAidEmergency}
                            onChange={handleChange}
                        />
                        <CheckCircle2 aria-hidden="true" />
                        Levensreddend handelen spoed
                    </label>
                </div>

                <div className="training-form__field training-form__field--checkbox">
                    <label htmlFor="competencyFirstAidNonEmergency">
                        <input
                            id="competencyFirstAidNonEmergency"
                            name="competencyFirstAidNonEmergency"
                            type="checkbox"
                            checked={formData.competencyFirstAidNonEmergency}
                            onChange={handleChange}
                        />
                        <CheckCircle2 aria-hidden="true" />
                        Eerste hulp niet-spoed
                    </label>
                </div>

                <div className="training-form__field training-form__field--checkbox">
                    <label htmlFor="competencyFireFighting">
                        <input
                            id="competencyFireFighting"
                            name="competencyFireFighting"
                            type="checkbox"
                            checked={formData.competencyFireFighting}
                            onChange={handleChange}
                        />
                        <CheckCircle2 aria-hidden="true" />
                        Brandbestrijding
                    </label>
                </div>

                <div className="training-form__field training-form__field--checkbox">
                    <label htmlFor="competencyEvacuation">
                        <input
                            id="competencyEvacuation"
                            name="competencyEvacuation"
                            type="checkbox"
                            checked={formData.competencyEvacuation}
                            onChange={handleChange}
                        />
                        <CheckCircle2 aria-hidden="true" />
                        Ontruiming
                    </label>
                </div>
                    </>
                )}
                    </div>
                </section>

                {mode === "edit" && (
                    <div className="training-form__field training-form__field--checkbox">
                        <label htmlFor="adminOverrideAllowed">
                            <input
                                id="adminOverrideAllowed"
                                name="adminOverrideAllowed"
                                type="checkbox"
                                checked={formData.adminOverrideAllowed}
                                onChange={handleChange}
                            />
                            <CheckCircle2 aria-hidden="true" />
                            Admin override toegestaan
                        </label>
                    </div>
                )}
            </div>

            <div className="training-form__actions">
                <button
                    type="submit"
                    disabled={
                        loading ||
                        locationsLoading ||
                        !formData.locationId ||
                        !formData.companyId ||
                        !selectedTrainingTypeValue
                    }
                >
                    {mode === "edit" ? <Save aria-hidden="true" /> : <Plus aria-hidden="true" />}
                    {loading
                        ? "Opslaan..."
                        : mode === "edit"
                            ? "Training opslaan"
                            : "Training aanmaken"}
                </button>
            </div>
        </form>
    );
}

function ScheduleField({ icon, label, name, type, value, onChange, min, required }) {
    const Icon = icon === "date" ? CalendarDays : Clock;
    return (
        <div className="training-form__field training-form__field--third training-form__field--schedule">
            <label htmlFor={name}>
                <Icon aria-hidden="true" />
                {label}
            </label>
            <input
                id={name}
                name={name}
                type={type}
                className="training-form__schedule-input"
                value={value}
                onChange={onChange}
                min={min}
                required={required}
            />
        </div>
    );
}

export default TrainingForm;
