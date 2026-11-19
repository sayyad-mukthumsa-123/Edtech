import { Chip } from "@mui/material";

function PlacementStatusBadge({ status }) {
  if (status === null || status === undefined || status.trim() === "") {
    return (
      <Chip
        aria-label="Missing placement status"
        color="default"
        label="Missing status"
        size="small"
        variant="outlined"
      />
    );
  }

  if (status === "Placed") {
    return (
      <Chip
        color="success"
        label={status}
        size="small"
        variant="outlined"
      />
    );
  }

  if (status === "Not Placed") {
    return (
      <Chip
        color="warning"
        label={status}
        size="small"
        variant="outlined"
      />
    );
  }

  return (
    <Chip
      aria-label={`Unrecognized placement status: ${status}`}
      color="error"
      label={`Unrecognized: ${status}`}
      size="small"
      variant="outlined"
    />
  );
}

export default PlacementStatusBadge;
