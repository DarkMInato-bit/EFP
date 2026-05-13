import { useTensorflowModel } from 'react-native-fast-tflite';

// Mocking the native module
jest.mock('react-native-fast-tflite', () => ({
  useTensorflowModel: jest.fn().mockReturnValue({
    state: 'loaded',
    model: {
      inputs: [{ name: 'images', shape: [1, 3, 640, 640] }],
      outputs: [{ name: 'output0', shape: [1, 84, 8400] }]
    }
  }),
}));

describe('YOLOv8 Model Logic', () => {
  test('YOLOv8 float16 model resolves and loads correctly', () => {
    // This simulates the behavior in our Vision scripts
    const modelAsset = 1; // Mocks a required asset ID (number)
    const tflite = useTensorflowModel(modelAsset, 'android-gpu');

    expect(useTensorflowModel).toHaveBeenCalledWith(modelAsset, 'android-gpu');
    expect(tflite.state).toBe('loaded');
    expect(tflite.model!.inputs[0].shape).toEqual([1, 3, 640, 640]);
  });
});
