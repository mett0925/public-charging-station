// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { fetchStations } from "../api/evCharger";
import useEvStations from "./useEvStations";

vi.mock("../api/evCharger", () => ({ fetchStations: vi.fn() }));

const data = (name) => ({ stations: [{ statId: name }], totalCount: 1 });

// 캐시는 모듈 전체에서 공유되니 테스트마다 다른 지역 코드를 씀
afterEach(() => {
  vi.useRealTimers();
  fetchStations.mockReset();
});

test("5분 안에 같은 지역을 다시 열면 요청하지 않고, 다시 시도는 새로 요청한다", async () => {
  fetchStations.mockResolvedValue(data("a"));
  const first = renderHook(() => useEvStations("A1"));
  await waitFor(() => expect(first.result.current.loading).toBe(false));
  first.unmount();

  const again = renderHook(() => useEvStations("A1"));
  expect(again.result.current.stations).toEqual(data("a").stations);
  expect(fetchStations).toHaveBeenCalledTimes(1);

  act(() => again.result.current.retry());
  expect(again.result.current.loading).toBe(true);
  await waitFor(() => expect(again.result.current.loading).toBe(false));
  expect(fetchStations).toHaveBeenCalledTimes(2);
});

test("5분이 지나 새로 받다가 실패하면 오래된 캐시를 계속 보여준다", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  fetchStations.mockResolvedValue(data("old"));
  const first = renderHook(() => useEvStations("B1"));
  await waitFor(() => expect(first.result.current.loading).toBe(false));
  first.unmount();

  vi.setSystemTime(Date.now() + 6 * 60 * 1000);
  fetchStations.mockRejectedValue(new Error("offline"));
  const again = renderHook(() => useEvStations("B1"));
  await waitFor(() => expect(fetchStations).toHaveBeenCalledTimes(2));
  await act(async () => {}); // 실패 처리(catch)가 끝나기를 기다림

  expect(again.result.current.error).toBeNull();
  expect(again.result.current.stations).toEqual(data("old").stations);
});

test("캐시가 없을 때 실패하면 오류를 보여준다", async () => {
  fetchStations.mockRejectedValue(new Error("offline"));
  const { result } = renderHook(() => useEvStations("C1"));
  await waitFor(() => expect(result.current.error?.message).toBe("offline"));
  expect(result.current.stations).toEqual([]);
});
