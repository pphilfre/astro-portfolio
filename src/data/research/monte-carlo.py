import random
import math
import matplotlib.pyplot as plt

NumberOfPointsInCircle = 0
sampleSizes = [100, 1000, 10000, 100000]
meanErrors = []

for sampleSize in sampleSizes:
    errors = []
    for run in range(100):
        NumberOfPointsInCircle = 0

        for i in range(sampleSize):
            x = random.random()
            y = random.random()

            if x*x + y*y < 1:
                NumberOfPointsInCircle += 1

        pi = 4 * NumberOfPointsInCircle / sampleSize
        error = (abs(pi - math.pi) / math.pi) * 100
        errors.append(error)

        #print(f"Sample: {sampleSize}, Run: {run + 1}")
        #print(f"Our Value: {pi}")
        #print(f"Error: {error:.3g}%")
    meanError = sum(errors) / len(errors)
    meanErrors.append(meanError)
    # print(f"Mean error: {meanError:.3g}%")

plt.plot(sampleSizes, meanErrors, marker="o")
plt.xlabel("Sample size")
plt.ylabel("Mean percentage error (%)")
plt.title("Monte Carlo Estimation of Pi")
plt.grid(True, which="both", alpha=0.3)
plt.xscale("log")
plt.yscale("log")
plt.show()
