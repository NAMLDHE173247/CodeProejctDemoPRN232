import requestApi from "./apis"; 

const pickData = (res) => res?.data?.data ?? res?.data?.Data;
const pickStatus = (res) => res?.data?.status ?? res?.data?.Status ?? "";
const pickCode = (res) => res?.data?.code ?? res?.data?.Code ?? 0;

export async function adminGetAllAuctions() {
  const res = await requestApi("auctions/admin/all", "GET");
  return { data: pickData(res), status: pickStatus(res), code: pickCode(res) };
}

export async function adminGetAuctionDetail(id) {
  const res = await requestApi(`auctions/admin/${id}`, "GET");
  return { data: pickData(res), status: pickStatus(res), code: pickCode(res) };
}

export async function adminSuspendAuction(id, reason) {
  const res = await requestApi(`auctions/admin/${id}/suspend`, "POST", { reason });
  return { data: pickData(res), status: pickStatus(res), code: pickCode(res) };
}

export async function adminUnsuspendAuction(id) {
  const res = await requestApi(`auctions/admin/${id}/unsuspend`, "POST");
  return { data: pickData(res), status: pickStatus(res), code: pickCode(res) };
}

export async function adminCancelAuction(id) {
  const res = await requestApi(`auctions/admin/${id}/cancel`, "POST");
  return { data: pickData(res), status: pickStatus(res), code: pickCode(res) };
}