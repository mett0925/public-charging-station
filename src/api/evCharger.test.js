import { expect, test, vi } from "vitest";
import { fetchStations, parseStations } from "./evCharger";

test("HTTP 오류와 인증 오류를 구분해 던진다", async () => {
  const respond = (ok, status, body) => vi.fn().mockResolvedValue({ ok, status, text: async () => body });
  vi.stubGlobal("fetch", respond(false, 502, "<html>Bad Gateway</html>"));
  await expect(fetchStations("11")).rejects.toThrow("HTTP 502");
  vi.stubGlobal("fetch", respond(true, 200, "<returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED</returnAuthMsg>"));
  await expect(fetchStations("11")).rejects.toThrow("API 인증 오류: SERVICE_KEY_IS_NOT_REGISTERED");
  vi.unstubAllGlobals();
});

test("충전기 행을 충전소 단위로 묶고, 삭제된 충전기는 뺀다", () => {
  const row = (statId, chgerId, extra = {}) => ({
    statId, chgerId, statNm: `충전소${statId}`, addr: "주소", lat: "37.5", lng: "127.0",
    chgerType: "04", stat: 2, delYn: "N", parkingFree: "Y", ...extra,
  });
  const json = {
    resultCode: "00",
    totalCount: 4,
    items: { item: [row("A", "01"), row("A", "02", { stat: 3 }), row("B", "01"), row("B", "02", { delYn: "Y" })] },
  };

  const { totalCount, stations } = parseStations(json);

  expect(totalCount).toBe(4);
  expect(stations.map((s) => [s.statId, s.chargers.length])).toEqual([["A", 2], ["B", 1]]);
  expect(stations[0]).toMatchObject({ lat: 37.5, parkingFree: true });
  expect(stations[0].chargers[1].stat).toBe("3");
});

test("결과 1건이면 item이 객체로 와도 처리하고, 오류 코드는 던진다", () => {
  const one = parseStations({ resultCode: "00", items: { item: { statId: "A", chgerId: "01", stat: "2" } } });
  expect(one.stations).toHaveLength(1);
  expect(parseStations({ resultCode: "00", items: "" }).stations).toEqual([]);
  expect(() => parseStations({ resultCode: "30", resultMsg: "SERVICE_KEY_IS_NOT_REGISTERED_ERROR" })).toThrow(
    "SERVICE_KEY_IS_NOT_REGISTERED_ERROR",
  );
  const keyError = { OpenAPI_ServiceResponse: { cmmMsgHeader: { errMsg: "SERVICE_KEY_IS_NULL" } } };
  expect(() => parseStations(keyError)).toThrow("SERVICE_KEY_IS_NULL");
});
