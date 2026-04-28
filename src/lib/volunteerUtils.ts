
export const isVolunteerAvailable = (volunteer: any): boolean => {
  if (!volunteer) return false;
  
  // Negative constraints (highest priority)
  if (
    volunteer.status === "Unavailable" || 
    volunteer.currentStatus === "Unavailable" || 
    volunteer.availabilityStatus === "unavailable"
  ) {
    return false;
  }

  // Positive flags
  return (
    volunteer.isActive === true ||
    volunteer.responderActive === true ||
    volunteer.status === "Available" ||
    volunteer.status === "Active" ||
    volunteer.currentStatus === "Available Now" ||
    volunteer.currentStatus === "Active" ||
    volunteer.availabilityStatus === "available"
  );
};
