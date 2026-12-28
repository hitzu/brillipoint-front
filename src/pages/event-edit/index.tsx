import { useRouter } from "next/router";
import { useEffect } from "react";

/** Events are searched and edited from the list; this keeps old links working. */
const EventEditIndex = () => {
  const router = useRouter();

  useEffect(() => {
    router.replace("/event-list");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
};

export default EventEditIndex;
