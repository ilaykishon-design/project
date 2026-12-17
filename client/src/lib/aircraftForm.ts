import type { Aircraft, AircraftInput } from '../types/fleet';

export function startingValues(aircraft: Aircraft | undefined, firstModelId: number): AircraftInput {
    if (!aircraft)
        return {
            tailNumber: '',
            serialNumber: '',
            modelId: firstModelId,
            seriesCode: '',
            baseName: '',
            readiness: 'READY',
            engineHours: 0,
            flightCount: 0,
        };

    return {
        tailNumber: aircraft.tailNumber,
        serialNumber: aircraft.serialNumber,
        modelId: aircraft.modelId,
        seriesCode: aircraft.seriesCode,
        baseName: aircraft.baseName,
        readiness: aircraft.readiness,
        engineHours: aircraft.engineHours,
        flightCount: aircraft.flightCount,
    };
}

export function trimText(form: AircraftInput): AircraftInput {
    return {
        ...form,
        tailNumber: form.tailNumber.trim(),
        serialNumber: form.serialNumber.trim(),
        seriesCode: form.seriesCode.trim(),
        baseName: form.baseName.trim(),
    };
}
